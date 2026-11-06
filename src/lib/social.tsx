import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useSession } from "./session";
import type { Entry } from "./entries";

export type Friendship = Tables<"friendships">;
export type Person = { id: string; display_name: string | null; username: string | null; visibility: string };

/** My friendships (pending + accepted) plus basic info about the other person. */
export function useFriends() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["friends", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: rows, error }, { data: people, error: pErr }] = await Promise.all([
        supabase
          .from("friendships")
          .select("*")
          // RLS lets the owner see everyone's friendships — keep it to mine.
          .or(`requester.eq.${user!.id},addressee.eq.${user!.id}`)
          .order("created_at", { ascending: false }),
        supabase.rpc("my_friend_people"),
      ]);
      if (error) throw error;
      if (pErr) throw pErr;
      const byId = new Map((people ?? []).map((p) => [p.id, p as Person]));
      return (rows ?? []).map((f) => {
        const otherId = f.requester === user!.id ? f.addressee : f.requester;
        const p = byId.get(otherId);
        return {
          ...f,
          otherId,
          incoming: f.addressee === user!.id,
          name: p?.display_name || p?.username || "Member",
          username: p?.username ?? null,
          visibility: p?.visibility ?? "private",
        };
      });
    },
  });
}

/** Entries my accepted friends have shared with me (respecting visibility + hidden). */
export function useFriendEntries(friends: { otherId: string; visibility: string }[]) {
  const ids = friends.filter((f) => f.visibility === "friends").map((f) => f.otherId).sort();
  return useQuery({
    queryKey: ["friend-entries", ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async (): Promise<Entry[]> => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .in("user_id", ids)
        // The owner role can read everything — only use what friends actually share.
        .eq("hidden_from_friends", false);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useFriendActions() {
  const qc = useQueryClient();
  const { user } = useSession();
  const done = () => {
    qc.invalidateQueries({ queryKey: ["friends"] });
    qc.invalidateQueries({ queryKey: ["friend-entries"] });
  };
  const send = useMutation({
    mutationFn: async (q: string) => {
      const term = q.trim();
      if (!term) throw new Error("Type a username or email.");
      const { data, error } = await supabase.rpc("find_member", { _q: term });
      if (error) throw error;
      const target = data?.[0];
      if (!target) throw new Error("No member found with that username or email.");
      const { error: insErr } = await supabase
        .from("friendships")
        .insert({ requester: user!.id, addressee: target.id });
      if (insErr) {
        if (insErr.code === "23505") throw new Error("You're already friends or a request is pending.");
        throw insErr;
      }
      return target.display_name || target.username || "them";
    },
    onSuccess: done,
  });
  const accept = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("friendships")
        .update({ status: "accepted", responded_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("friendships").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: done,
  });
  return { send, accept, remove };
}

/** Same title across libraries: external id when we have it, else the title. */
export function titleKey(e: Pick<Entry, "external_id" | "title">) {
  return e.external_id || "t:" + e.title.trim().toLowerCase();
}

/**
 * Taste match between two people, from titles both have rated.
 * Uses the average rating gap: identical ratings → 100%, a 10-point gap → 0%.
 * Mean-centred cosine similarity joins in once there are 3+ shared titles,
 * so "we both rate everything 9" doesn't look like a perfect match.
 */
export function tasteMatch(mine: Entry[], theirs: Entry[]) {
  const theirByKey = new Map(theirs.filter((e) => e.rating != null).map((e) => [titleKey(e), e]));
  const pairs: { title: string; you: number; them: number }[] = [];
  for (const e of mine) {
    if (e.rating == null) continue;
    const t = theirByKey.get(titleKey(e));
    if (t) pairs.push({ title: e.title, you: Number(e.rating), them: Number(t.rating) });
  }
  if (pairs.length === 0) return { score: null as number | null, pairs };
  const gap = pairs.reduce((a, p) => a + Math.abs(p.you - p.them), 0) / pairs.length;
  let score = 100 * (1 - gap / 10);
  if (pairs.length >= 3) {
    const my = pairs.reduce((a, p) => a + p.you, 0) / pairs.length;
    const th = pairs.reduce((a, p) => a + p.them, 0) / pairs.length;
    let dot = 0, na = 0, nb = 0;
    for (const p of pairs) {
      const a = p.you - my, b = p.them - th;
      dot += a * b; na += a * a; nb += b * b;
    }
    if (na > 0 && nb > 0) {
      const cos = dot / Math.sqrt(na * nb); // −1 … 1
      score = 0.6 * score + 0.4 * ((cos + 1) / 2) * 100;
    }
  }
  return { score: Math.round(Math.max(0, Math.min(100, score))), pairs };
}

/** Titles both people have on "Plan to watch". */
export function watchTogether(mine: Entry[], theirs: Entry[]) {
  const theirPlan = new Set(theirs.filter((e) => e.status === "Plan to watch").map(titleKey));
  return mine.filter((e) => e.status === "Plan to watch" && theirPlan.has(titleKey(e)));
}

/** Top genres across a set of entries. */
export function topGenres(entries: Entry[], n = 3) {
  const c = new Map<string, number>();
  for (const e of entries) for (const g of e.genres ?? []) c.set(g, (c.get(g) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([g]) => g);
}

/** Sidebar badge: number of incoming friend requests (renders nothing when 0). */
export function FriendRequestBadge() {
  const { data = [] } = useFriends();
  const n = data.filter((r) => r.status === "pending" && r.incoming).length;
  if (!n) return null;
  return (
    <span className="badge" style={{ marginLeft: "auto", background: "#C1121F", color: "#F8F9FA" }}>
      {n}
    </span>
  );
}

function makeCode() {
  const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const part = (n: number) => Array.from({ length: n }, () => ch[Math.floor(Math.random() * ch.length)]).join("");
  return `WV-${part(4)}-${part(3)}`;
}

/** Invite codes I created (anyone can create them). */
export function useMyInvites() {
  const { user } = useSession();
  const qc = useQueryClient();
  const list = useQuery({
    queryKey: ["my-invites", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invite_codes")
        .select("*")
        .eq("created_by", user!.id)
        .order("created_at", { ascending: false })
        .limit(10);
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["my-invites"] });
  const create = useMutation({
    mutationFn: async () => {
      const code = makeCode();
      const { error } = await supabase.from("invite_codes").insert({ code, created_by: user!.id });
      if (error) throw error;
      return code;
    },
    onSuccess: refresh,
  });
  const revoke = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("invite_codes").update({ revoked: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  const redeem = useMutation({
    mutationFn: async (code: string) => {
      const { data, error } = await supabase.rpc("redeem_invite", { _code: code.trim().toUpperCase() });
      if (error) {
        if (error.message.includes("OWN_CODE")) throw new Error("That's your own invite code.");
        throw new Error("That invite code isn't valid or was already used.");
      }
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["friends"] });
      qc.invalidateQueries({ queryKey: ["friend-entries"] });
    },
  });
  return { list, create, revoke, redeem };
}

export function inviteLink(code: string) {
  return `${window.location.origin}/auth?invite=${encodeURIComponent(code)}`;
}
