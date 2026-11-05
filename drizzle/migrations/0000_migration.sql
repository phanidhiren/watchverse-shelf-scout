
create type public.app_role as enum ('owner', 'member');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create policy "Users read own roles; owner reads all" on public.user_roles
for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  username text unique,
  avatar_url text,
  visibility text not null default 'private' check (visibility in ('private','friends')),
  consent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Own profile or owner read" on public.profiles for select to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'owner'));
create policy "Own profile or owner update" on public.profiles for update to authenticated
  using (id = auth.uid() or public.has_role(auth.uid(), 'owner'))
  with check (id = auth.uid() or public.has_role(auth.uid(), 'owner'));
create policy "Owner delete profiles" on public.profiles for delete to authenticated
  using (public.has_role(auth.uid(), 'owner'));

create table public.invite_codes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  created_by uuid,
  created_at timestamptz not null default now(),
  used_by uuid,
  used_at timestamptz,
  revoked boolean not null default false
);
grant select, insert, update, delete on public.invite_codes to authenticated;
grant all on public.invite_codes to service_role;
alter table public.invite_codes enable row level security;
create policy "Owner manages invites" on public.invite_codes for all to authenticated
  using (public.has_role(auth.uid(), 'owner')) with check (public.has_role(auth.uid(), 'owner'));

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  title text not null,
  external_id text,
  source text not null default 'manual' check (source in ('tmdb','anilist','manual')),
  poster_url text,
  backdrop_url text,
  year int,
  category text not null default 'Movie' check (category in ('Movie','Anime','Series','Documentary','Other')),
  format text,
  original_language text,
  watched_in text check (watched_in in ('Sub','Dub','Original')),
  genres text[] not null default '{}',
  tags text[] not null default '{}',
  status text not null default 'Completed' check (status in ('Watching','Completed','On hold','Dropped','Plan to watch','Rewatching')),
  season int,
  episode int,
  total_episodes int,
  rating numeric(3,1) check (rating is null or (rating >= 0 and rating <= 10 and rating * 2 = floor(rating * 2))),
  sub_ratings jsonb not null default '{}'::jsonb,
  liked_text text,
  disliked_text text,
  favourite_characters jsonb not null default '[]'::jsonb,
  spoiler_notes text,
  platform text,
  started_at date,
  finished_at date,
  rewatch_count int not null default 0,
  hidden_from_friends boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index entries_user_idx on public.entries(user_id, created_at desc);
grant select, insert, update, delete on public.entries to authenticated;
grant all on public.entries to service_role;
alter table public.entries enable row level security;
create policy "Own entries or owner read" on public.entries for select to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));
create policy "Insert own entries" on public.entries for insert to authenticated
  with check (user_id = auth.uid());
create policy "Own entries or owner update" on public.entries for update to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'))
  with check (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));
create policy "Own entries or owner delete" on public.entries for delete to authenticated
  using (user_id = auth.uid() or public.has_role(auth.uid(), 'owner'));

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger entries_touch before update on public.entries for each row execute function public.touch_updated_at();
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- Signup gate: first account = owner; afterwards a valid unused invite + consent are required.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  v_consent boolean := coalesce((new.raw_user_meta_data->>'consent')::boolean, false);
  v_invite uuid;
  v_is_first boolean;
begin
  perform pg_advisory_xact_lock(424242);
  select not exists (select 1 from public.user_roles where role = 'owner') into v_is_first;
  if not v_is_first then
    if not v_consent then
      raise exception 'CONSENT_REQUIRED';
    end if;
    select id into v_invite from public.invite_codes
      where code = v_code and used_by is null and not revoked for update;
    if v_invite is null then
      raise exception 'INVALID_INVITE';
    end if;
    update public.invite_codes set used_by = new.id, used_at = now() where id = v_invite;
  end if;
  insert into public.profiles (id, display_name, username, consent_at)
  values (new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), nullif(new.raw_user_meta_data->>'full_name',''), split_part(new.email, '@', 1)),
    null,
    case when v_consent then now() else null end);
  insert into public.user_roles (user_id, role) values (new.id, case when v_is_first then 'owner'::public.app_role else 'member'::public.app_role end);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- Public pre-check so the sign-up form can validate a code before submitting.
create or replace function public.check_invite(_code text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.invite_codes where code = upper(trim(_code)) and used_by is null and not revoked)
    or not exists (select 1 from public.user_roles where role = 'owner')
$$;
grant execute on function public.check_invite(text) to anon, authenticated;

-- Owner-only user list with emails and entry counts.
create or replace function public.admin_list_users()
returns table (id uuid, display_name text, username text, email text, role text, entry_count bigint, joined_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'owner') then raise exception 'FORBIDDEN'; end if;
  return query
    select u.id, p.display_name, p.username, u.email::text,
      coalesce((select r.role::text from public.user_roles r where r.user_id = u.id order by (r.role = 'owner') desc limit 1), 'member'),
      (select count(*) from public.entries e where e.user_id = u.id),
      u.created_at, u.last_sign_in_at
    from auth.users u left join public.profiles p on p.id = u.id
    order by u.created_at;
end $$;
revoke execute on function public.admin_list_users() from anon, public;
grant execute on function public.admin_list_users() to authenticated;
