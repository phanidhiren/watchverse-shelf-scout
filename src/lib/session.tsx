import { useEffect, useRef, useState, type ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { MobileNav } from "@/components/MobileNav";

/** Current Supabase session, kept in sync with sign-in / sign-out events. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      setLoading(false);
    });
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  return { session, user: session?.user ?? null, loading };
}

export type Me = {
  id: string;
  email: string;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  visibility: "private" | "friends";
  role: "owner" | "member";
  consentAt: string | null;
};

/** Invite code parked before a Google redirect, redeemed after sign-in. */
export const PENDING_INVITE_KEY = "wv_pending_invite";

/** The signed-in user's profile + role. */
export function useMe() {
  const { user, loading } = useSession();
  const query = useQuery({
    queryKey: ["me", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Me> => {
      const [{ data: profile, error: pErr }, { data: roles, error: rErr }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", user!.id),
      ]);
      if (pErr) throw pErr;
      if (rErr) throw rErr;
      const isOwner = (roles ?? []).some((r) => r.role === "owner");
      return {
        id: user!.id,
        email: user!.email ?? "",
        displayName:
          profile?.display_name || (user!.user_metadata?.["display_name"] as string) || "there",
        username: profile?.username ?? null,
        avatarUrl: profile?.avatar_url ?? null,
        visibility: (profile?.visibility as "private" | "friends") ?? "private",
        role: isOwner ? "owner" : "member",
        consentAt: profile?.consent_at ?? null,
      };
    },
  });
  return { me: query.data, user, loading: loading || (!!user && query.isLoading), query };
}

/** Time-of-day greeting used on the dashboard. */
export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 5) return "Late night";
  if (h < 12) return "Morning";
  if (h < 17) return "Afternoon";
  return "Evening";
}

/** Remember where you were going, then send you to sign in. */
export const RETURN_TO_KEY = "wv_return_to";
function SignInRedirect() {
  useEffect(() => {
    try {
      const here = window.location.pathname + window.location.search;
      if (here !== "/" && !here.startsWith("/auth")) sessionStorage.setItem(RETURN_TO_KEY, here);
    } catch {}
  }, []);
  return <Navigate to="/auth" replace />;
}

function GateSplash() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#0A0A0F",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#A8B2C1",
        fontFamily: "'Cinzel Decorative', Georgia, serif",
        letterSpacing: ".08em",
        fontSize: "22px",
      }}
      aria-busy="true"
    >
      WATCHVERSE
    </div>
  );
}

/**
 * Protects an app page: logged-out visitors go to the landing page.
 * Also marks <html data-role="owner|member"> so members never see the Admin link.
 */
function ConsentScreen({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);
  async function confirm() {
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ consent_at: new Date().toISOString() }).eq("id", userId);
    setBusy(false);
    if (error) {
      toast.error("Couldn't save — please try again.");
      return;
    }
    qc.invalidateQueries({ queryKey: ["me"] });
  }
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "radial-gradient(60% 50% at 30% 20%, rgba(193,18,31,.35), transparent 70%), radial-gradient(60% 50% at 80% 90%, rgba(29,78,216,.4), transparent 70%), #0A0A0F",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        color: "#F8F9FA",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "460px",
          width: "100%",
          padding: "32px",
          borderRadius: "16px",
          background: "rgba(27,29,39,.7)",
          border: "1px solid rgba(248,249,250,.08)",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <span style={{ fontFamily: "'Cinzel Decorative', Georgia, serif", fontSize: "24px", fontWeight: 700 }}>
          One quick thing
        </span>
        <p style={{ margin: 0, color: "#C9D1DC", lineHeight: 1.6 }}>
          WATCHVERSE is run by its owner, who can view and manage all accounts and entries. Your library
          is private from other members unless you choose to share it with friends.
        </p>
        <label style={{ display: "flex", gap: "12px", alignItems: "flex-start", cursor: "pointer", fontSize: "14px", color: "#E9E2C6" }}>
          <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: "20px", height: "20px", accentColor: "#C1121F" }} />
          I understand the site owner can view and manage all accounts and entries.
        </label>
        <button
          onClick={confirm}
          disabled={!ok || busy}
          style={{
            minHeight: "52px",
            borderRadius: "12px",
            border: 0,
            color: "#F8F9FA",
            font: "600 15px Inter, sans-serif",
            cursor: ok ? "pointer" : "not-allowed",
            opacity: ok ? 1 : 0.5,
            background: "linear-gradient(90deg,#C1121F,#1D4ED8)",
          }}
        >
          {busy ? "Saving…" : "Continue to WATCHVERSE"}
        </button>
      </div>
    </div>
  );
}

export function AuthGate({ children, ownerOnly = false }: { children: ReactNode; ownerOnly?: boolean }) {
  const { me, user, loading } = useMe();
  const qc = useQueryClient();
  const redeemed = useRef(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (me) document.documentElement.dataset["role"] = me.role;
    else if (!user) delete document.documentElement.dataset["role"];
  }, [me, user]);

  // Finish an invite that came through Google sign-up.
  useEffect(() => {
    if (!user || redeemed.current) return undefined;
    let code: string | null = null;
    try {
      code = localStorage.getItem(PENDING_INVITE_KEY);
      if (code) localStorage.removeItem(PENDING_INVITE_KEY);
    } catch {}
    if (!code) return undefined;
    redeemed.current = true;
    supabase.rpc("redeem_invite", { _code: code }).then(({ data, error }) => {
      if (error) {
        const m = error.message;
        toast.error(
          m.includes("OWN_CODE")
            ? "That's your own invite code."
            : "That invite code isn't valid or was already used.",
        );
        return;
      }
      qc.invalidateQueries({ queryKey: ["friends"] });
      toast.success(`You and ${data} are now friends!`);
    });
    return undefined;
  }, [user, qc]);

  if (loading) return <GateSplash />;
  if (!user) return <SignInRedirect />;
  if (me && me.role === "member" && !me.consentAt) return <ConsentScreen userId={me.id} />;
  if (ownerOnly && me && me.role !== "owner") return <Navigate to="/dashboard" />;
  if (ownerOnly && !me) return <GateSplash />;
  return (
    <>
      {children}
      <MobileNav isOwner={me?.role === "owner"} avatarUrl={me?.avatarUrl ?? null} initial={me?.displayName?.[0]} />
    </>
  );
}
