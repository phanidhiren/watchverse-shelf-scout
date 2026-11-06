import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { useSession } from "./session";

export type Entry = Tables<"entries">;
export type EntryInsert = TablesInsert<"entries">;
export type EntryUpdate = TablesUpdate<"entries">;

export type FavouriteCharacter = {
  name: string;
  image_url?: string | null;
  source_id?: string | null;
  /** How much the user loves this character, 0–10 (independent of the title rating). */
  love?: number | null;
};

export const CATEGORIES = ["Movie", "Anime", "Series", "Documentary", "Other"] as const;
export const STATUSES = [
  "Watching",
  "Completed",
  "On hold",
  "Dropped",
  "Plan to watch",
  "Rewatching",
] as const;

/** Sub-rating keys stored in entries.sub_ratings, in display order. */
export const SUB_KEYS = [
  "story",
  "characters",
  "acting_voice",
  "visuals_animation",
  "music",
  "ending",
  "rewatch_value",
] as const;
export type SubKey = (typeof SUB_KEYS)[number];

export function subLabel(key: SubKey, category?: string | null) {
  const anime = category === "Anime";
  switch (key) {
    case "story":
      return "Story";
    case "characters":
      return "Characters";
    case "acting_voice":
      return anime ? "Voice acting" : "Acting";
    case "visuals_animation":
      return anime ? "Animation" : "Visuals";
    case "music":
      return "Music";
    case "ending":
      return "Ending";
    case "rewatch_value":
      return "Rewatch value";
  }
}

export function getSubs(e: Pick<Entry, "sub_ratings">): Partial<Record<SubKey, number>> {
  const raw = (e.sub_ratings ?? {}) as Record<string, unknown>;
  const out: Partial<Record<SubKey, number>> = {};
  for (const k of SUB_KEYS) {
    const v = Number(raw[k]);
    if (raw[k] != null && Number.isFinite(v)) out[k] = v;
  }
  return out;
}

export function getChars(e: Pick<Entry, "favourite_characters">): FavouriteCharacter[] {
  const raw = e.favourite_characters;
  return Array.isArray(raw) ? (raw as unknown as FavouriteCharacter[]).filter((c) => c?.name) : [];
}

/** Stable dark accent colour per title, used behind posters that have no image. */
const PALETTE = ["#3a0d12", "#1a2a4a", "#3b2a6b", "#5a3a1a", "#1f4a3a", "#4a1a3a", "#1a3a5a", "#6a4a12", "#2a3a2a", "#5a1a2a"];
export function accentFor(title: string) {
  let h = 0;
  for (let i = 0; i < title.length; i++) h = (h * 31 + title.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

export function fmtRating(r: number | null | undefined) {
  if (r == null) return "—";
  return Number.isInteger(Number(r)) ? String(Number(r)) : Number(r).toFixed(1);
}

export function metaLine(e: Pick<Entry, "category" | "original_language" | "year">) {
  return [e.category, e.original_language, e.year].filter(Boolean).join(" · ");
}

export const STATUS_COLOUR: Record<string, string> = {
  Completed: "#F8F9FA",
  Watching: "#8FB6FF",
  "On hold": "#C9D1DC",
  Dropped: "#FF9AA2",
  "Plan to watch": "#8FB6FF",
  Rewatching: "#FFB3B8",
};

/** All of the signed-in user's own entries (newest first). */
export function useEntries() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["entries", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Entry[]> => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        // RLS lets the owner read everyone's rows — always scope to "mine".
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useEntry(id: string | undefined) {
  return useQuery({
    queryKey: ["entry", id],
    enabled: !!id,
    queryFn: async (): Promise<Entry | null> => {
      const { data, error } = await supabase.from("entries").select("*").eq("id", id!).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, values }: { id?: string; values: EntryInsert }) => {
      if (id) {
        const { data, error } = await supabase.from("entries").update(values).eq("id", id).select().single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase.from("entries").insert(values).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ["entries"] });
      qc.setQueryData(["entry", row.id], row);
    },
  });
}

export function useUpdateEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: EntryUpdate }) => {
      const { data, error } = await supabase.from("entries").update(patch).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (row) => {
      qc.invalidateQueries({ queryKey: ["entries"] });
      qc.setQueryData(["entry", row.id], row);
    },
  });
}

export function useDeleteEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("entries").delete().eq("id", id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entries"] }),
  });
}

/** Download the user's entries as a JSON file. */
export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Insert several entries at once (Bulk add). */
export function useBulkInsert() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rows: EntryInsert[]) => {
      const { data, error } = await supabase.from("entries").insert(rows).select("id");
      if (error) throw error;
      return data ?? [];
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entries"] }),
  });
}
