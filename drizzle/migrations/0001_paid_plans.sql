-- Paid access plans: invite codes carry a plan (monthly = 30 days, yearly = 365 days).
-- profiles.access_until NULL = free access with no expiry (owner + members who joined before paid plans).
-- Idempotent on purpose: safe to run again.
alter table public.invite_codes add column if not exists plan text not null default 'monthly';
--> statement-breakpoint
alter table public.invite_codes add column if not exists days int not null default 30;
--> statement-breakpoint
alter table public.invite_codes add column if not exists note text;
--> statement-breakpoint
alter table public.invite_codes drop constraint if exists invite_codes_plan_check;
--> statement-breakpoint
alter table public.invite_codes add constraint invite_codes_plan_check check (plan in ('monthly','yearly'));
--> statement-breakpoint
alter table public.invite_codes drop constraint if exists invite_codes_days_check;
--> statement-breakpoint
alter table public.invite_codes add constraint invite_codes_days_check check (days > 0);
--> statement-breakpoint
alter table public.profiles add column if not exists access_until timestamptz;
--> statement-breakpoint
create or replace function public.guard_access_until() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.access_until is distinct from old.access_until
     and current_user not in ('postgres', 'supabase_admin', 'service_role')
     and not public.has_role(auth.uid(), 'owner') then
    raise exception 'FORBIDDEN';
  end if;
  return new;
end $$;
--> statement-breakpoint
drop trigger if exists profiles_guard_access on public.profiles;
--> statement-breakpoint
create trigger profiles_guard_access before update on public.profiles
  for each row execute function public.guard_access_until();
--> statement-breakpoint
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(coalesce(new.raw_user_meta_data->>'invite_code', '')));
  v_consent boolean := coalesce((new.raw_user_meta_data->>'consent')::boolean, false);
  v_inv record;
  v_is_first boolean;
begin
  perform pg_advisory_xact_lock(424242);
  select not exists (select 1 from public.user_roles where role = 'owner') into v_is_first;
  if not v_is_first then
    select id, days into v_inv from public.invite_codes
      where code = v_code and used_by is null and not revoked for update;
    if not found then
      raise exception 'invalid_invite' using errcode = 'P0001';
    end if;
    update public.invite_codes set used_by = new.id, used_at = now() where id = v_inv.id;
  end if;
  insert into public.profiles (id, display_name, username, consent_at, access_until)
  values (new.id,
    coalesce(nullif(new.raw_user_meta_data->>'display_name',''), nullif(new.raw_user_meta_data->>'full_name',''),
             nullif(new.raw_user_meta_data->>'name',''), split_part(new.email, '@', 1)),
    null,
    case when v_consent then now() else null end,
    case when v_is_first then null else now() + make_interval(days => v_inv.days) end);
  insert into public.user_roles (user_id, role)
  values (new.id, case when v_is_first then 'owner'::public.app_role else 'member'::public.app_role end);
  return new;
end $$;
--> statement-breakpoint
drop function if exists public.owner_create_invite();
--> statement-breakpoint
create or replace function public.owner_create_invite(_plan text default 'monthly', _note text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  v_code text; i int;
  v_plan text := lower(coalesce(_plan, 'monthly'));
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'owner') then
    raise exception 'FORBIDDEN';
  end if;
  if v_plan not in ('monthly','yearly') then raise exception 'BAD_PLAN'; end if;
  loop
    v_code := 'WV-';
    for i in 1..8 loop
      v_code := v_code || substr(v_alpha, 1 + floor(random()*length(v_alpha))::int, 1);
      if i = 4 then v_code := v_code || '-'; end if;
    end loop;
    exit when not exists (select 1 from public.invite_codes where code = v_code);
  end loop;
  insert into public.invite_codes (code, created_by, plan, days, note)
  values (v_code, auth.uid(), v_plan, case when v_plan = 'yearly' then 365 else 30 end, nullif(trim(coalesce(_note,'')), ''));
  return v_code;
end $$;
--> statement-breakpoint
revoke execute on function public.owner_create_invite(text, text) from anon, public;
--> statement-breakpoint
grant execute on function public.owner_create_invite(text, text) to authenticated;
--> statement-breakpoint
create or replace function public.redeem_code(_code text) returns timestamptz
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_inv record;
  v_until timestamptz;
  v_new timestamptz;
begin
  if v_uid is null then raise exception 'NOT_SIGNED_IN'; end if;
  select access_until into v_until from public.profiles where id = v_uid;
  if v_until is null then raise exception 'no_expiry' using errcode = 'P0001'; end if;
  select id, days into v_inv from public.invite_codes
    where code = upper(trim(_code)) and used_by is null and not revoked for update;
  if not found then raise exception 'invalid_invite' using errcode = 'P0001'; end if;
  update public.invite_codes set used_by = v_uid, used_at = now() where id = v_inv.id;
  v_new := greatest(v_until, now()) + make_interval(days => v_inv.days);
  update public.profiles set access_until = v_new where id = v_uid;
  return v_new;
end $$;
--> statement-breakpoint
revoke execute on function public.redeem_code(text) from anon, public;
--> statement-breakpoint
grant execute on function public.redeem_code(text) to authenticated;
