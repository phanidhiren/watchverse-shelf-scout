import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/*
 * Owner-only admin actions. Every handler re-checks the caller's role on the
 * server before touching the service-role client.
 */

async function assertOwner(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", {
    _user_id: context.userId,
    _role: "owner",
  });
  if (error || data !== true) throw new Error("FORBIDDEN");
}

export type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "member";
  entryCount: number;
  hiddenCount: number;
  visibility: string;
  joinedAt: string;
  lastSignInAt: string | null;
  suspended: boolean;
  inviteCode: string | null;
  /** null = free access with no expiry (owner and members from before paid plans). */
  accessUntil: string | null;
};

export const adminListUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<AdminUser[]> => {
    await assertOwner(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [{ data: base, error }, authList, { data: profiles }, { data: invites }, { data: hidden }] =
      await Promise.all([
        context.supabase.rpc("admin_list_users"),
        supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
        supabaseAdmin.from("profiles").select("*"),
        supabaseAdmin.from("invite_codes").select("code, used_by"),
        supabaseAdmin.from("entries").select("user_id").eq("hidden_from_friends", true),
      ]);
    if (error) throw new Error(error.message);

    const banned = new Map<string, boolean>();
    for (const u of authList.data?.users ?? []) {
      const until = (u as any).banned_until as string | null | undefined;
      banned.set(u.id, !!until && new Date(until).getTime() > Date.now());
    }
    const vis = new Map((profiles ?? []).map((p: any) => [p.id, p.visibility]));
    const until = new Map((profiles ?? []).map((p: any) => [p.id, (p.access_until as string | null) ?? null]));
    const inv = new Map((invites ?? []).filter((i: any) => i.used_by).map((i: any) => [i.used_by, i.code]));
    const hiddenCounts = new Map<string, number>();
    for (const h of hidden ?? []) hiddenCounts.set(h.user_id, (hiddenCounts.get(h.user_id) ?? 0) + 1);

    return (base ?? []).map((u: any) => ({
      id: u.id,
      name: u.display_name || (u.email ? String(u.email).split("@")[0] : "Member"),
      email: u.email ?? "",
      role: u.role === "owner" ? "owner" : "member",
      entryCount: Number(u.entry_count ?? 0),
      hiddenCount: hiddenCounts.get(u.id) ?? 0,
      visibility: vis.get(u.id) === "friends" ? "Friends only" : "Private",
      joinedAt: u.joined_at,
      lastSignInAt: u.last_sign_in_at ?? null,
      suspended: banned.get(u.id) ?? false,
      inviteCode: inv.get(u.id) ?? null,
      accessUntil: until.get(u.id) ?? null,
    }));
  });

export const adminSetSuspended = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { userId: string; suspend: boolean }) => ({
    userId: String(d.userId),
    suspend: !!d.suspend,
  }))
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    if (data.userId === context.userId) throw new Error("You can't suspend yourself.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, {
      ban_duration: data.suspend ? "876000h" : "none",
    } as any);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminRemoveUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator((d: { userId: string }) => ({ userId: String(d.userId) }))
  .handler(async ({ data, context }) => {
    await assertOwner(context);
    if (data.userId === context.userId) throw new Error("You can't remove the owner account.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // entries.user_id has no FK, so clear the member's data explicitly first.
    await supabaseAdmin.from("entries").delete().eq("user_id", data.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** A member deleting their own account from Settings. */
export const deleteMyAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isOwner } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "owner",
    });
    if (isOwner === true) throw new Error("The owner account can't be deleted from here.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("entries").delete().eq("user_id", context.userId);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
