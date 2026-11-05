import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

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
};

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
export function AuthGate({ children, ownerOnly = false }: { children: ReactNode; ownerOnly?: boolean }) {
  const { me, user, loading } = useMe();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (me) document.documentElement.dataset["role"] = me.role;
    else if (!user) delete document.documentElement.dataset["role"];
  }, [me, user]);

  if (loading) return <GateSplash />;
  if (!user) return <Navigate to="/" />;
  if (ownerOnly && me && me.role !== "owner") return <Navigate to="/dashboard" />;
  if (ownerOnly && !me) return <GateSplash />;
  return <>{children}</>;
}
