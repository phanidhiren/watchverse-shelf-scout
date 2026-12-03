/* Small per-account settings saved on the profile (profiles.prefs jsonb),
   so pins and check-in choices follow you to every device. */
import { useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/session";
import type { Json } from "@/integrations/supabase/types";

export type Prefs = {
  /** Hall character keys pinned to the dashboard showcase (in pin order). */
  hallPins?: string[];
  /** Check-in question ids answered "Not this one" / dismissed. */
  checkinDismissed?: string[];
  /** Epoch ms until which check-ins are paused. */
  checkinPausedUntil?: number;
  /** TMDB collection per movie id: [collectionId, name, releasedCount] or 0 for none. */
  colCache?: Record<string, [number, string, number] | 0>;
  /** OTT services you subscribe to (keys from MY_APPS). */
  myApps?: string[];
  /** Only show Suggest picks streaming on your apps. */
  myAppsOnly?: boolean;
  /** Confirmed 18+ before using the 18+ Suggest categories. */
  adultOk?: boolean;
};

const LEGACY_DISMISS = "wv_checkin_dismissed";
const LEGACY_PAUSE = "wv_checkin_paused_until";

export function usePrefs() {
  const { user } = useSession();
  const qc = useQueryClient();
  const key = ["prefs", user?.id];

  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    queryFn: async (): Promise<Prefs> => {
      const { data, error } = await supabase.from("profiles").select("prefs").eq("id", user!.id).maybeSingle();
      if (error) throw error;
      return ((data?.prefs ?? {}) as Prefs) || {};
    },
  });

  const save = useMutation({
    mutationFn: async (patch: Partial<Prefs>) => {
      // Read-modify-write against the latest copy so two tabs don't clobber each other's keys.
      const { data, error: rErr } = await supabase.from("profiles").select("prefs").eq("id", user!.id).maybeSingle();
      if (rErr) throw rErr;
      const next = { ...((data?.prefs ?? {}) as Prefs), ...patch };
      const { error } = await supabase.from("profiles").update({ prefs: next as Json }).eq("id", user!.id);
      if (error) throw error;
      return next;
    },
    onMutate: async (patch) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Prefs>(key);
      qc.setQueryData<Prefs>(key, { ...(prev ?? {}), ...patch });
      return { prev };
    },
    onError: (_e, _p, ctx) => ctx?.prev && qc.setQueryData(key, ctx.prev),
    onSuccess: (next) => qc.setQueryData(key, next),
  });

  // One-time move of check-in choices that used to live only on this device.
  const migrated = useRef(false);
  useEffect(() => {
    if (!user || !query.data || migrated.current || typeof window === "undefined") return;
    migrated.current = true;
    try {
      const local: string[] = JSON.parse(localStorage.getItem(LEGACY_DISMISS) ?? "[]");
      const pause = Number(localStorage.getItem(LEGACY_PAUSE) ?? 0);
      const have = new Set(query.data.checkinDismissed ?? []);
      const add = local.filter((x) => !have.has(x));
      const patch: Partial<Prefs> = {};
      if (add.length) patch.checkinDismissed = [...have, ...add].slice(-3000);
      if (pause > (query.data.checkinPausedUntil ?? 0)) patch.checkinPausedUntil = pause;
      if (Object.keys(patch).length) save.mutate(patch);
      localStorage.removeItem(LEGACY_DISMISS);
      localStorage.removeItem(LEGACY_PAUSE);
    } catch {}
  }, [user, query.data, save]);

  return { prefs: query.data ?? {}, loaded: query.isSuccess, save };
}
