/* Downloads for the owner: one member's data, or everyone's. Owner RLS lets these queries read all rows. */
import { supabase } from "@/integrations/supabase/client";
import type { Entry } from "@/lib/entries";

export const CSV_COLS = [
  "title", "category", "format", "year", "original_language", "status", "rating", "genres", "tags",
  "liked_tags", "disliked_tags", "platform", "season", "episode", "total_episodes", "runtime_minutes",
  "started_at", "finished_at", "rewatch_count", "liked_text", "disliked_text", "hidden_from_friends", "external_id", "source",
] as const;

export function csvCell(v: unknown) {
  const s = v == null ? "" : Array.isArray(v) ? v.join("; ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function download(filename: string, body: string, type: string) {
  const blob = new Blob([type === "text/csv" ? "﻿" + body : body], { type }); // BOM so Excel reads ₹/emoji correctly
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "member";
const today = () => new Date().toISOString().slice(0, 10);

async function allEntries(userId?: string): Promise<Entry[]> {
  const out: Entry[] = [];
  for (let from = 0; ; from += 1000) {
    let q = supabase.from("entries").select("*").order("created_at", { ascending: true }).range(from, from + 999);
    if (userId) q = q.eq("user_id", userId);
    const { data, error } = await q;
    if (error) throw error;
    out.push(...((data ?? []) as Entry[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export type ExportMember = { id: string; name: string; email?: string | null; role?: string; joinedAt?: string };

export async function exportMember(m: ExportMember, format: "json" | "csv") {
  const [entries, { data: profile }] = await Promise.all([
    allEntries(m.id),
    supabase.from("profiles").select("display_name, username, visibility, avatar_url, created_at").eq("id", m.id).maybeSingle(),
  ]);
  const base = `watchverse-${slug(m.name)}-${today()}`;
  if (format === "json") {
    download(`${base}.json`, JSON.stringify({ exportedAt: new Date().toISOString(), member: { ...m, profile }, entries }, null, 2), "application/json");
  } else {
    const rows = entries.map((e: any) => CSV_COLS.map((c) => csvCell(e[c])).join(","));
    download(`${base}.csv`, [CSV_COLS.join(","), ...rows].join("\n"), "text/csv");
  }
  return entries.length;
}

export async function exportEveryone(members: ExportMember[], format: "json" | "csv") {
  const entries = await allEntries();
  const byUser = new Map<string, Entry[]>();
  for (const e of entries) byUser.set(e.user_id, [...(byUser.get(e.user_id) ?? []), e]);
  const base = `watchverse-all-members-${today()}`;
  if (format === "json") {
    download(
      `${base}.json`,
      JSON.stringify(
        { exportedAt: new Date().toISOString(), members: members.map((m) => ({ ...m, entries: byUser.get(m.id) ?? [] })) },
        null,
        2,
      ),
      "application/json",
    );
  } else {
    const who = new Map(members.map((m) => [m.id, m]));
    const head = ["member", "email", ...CSV_COLS];
    const rows = entries.map((e: any) => {
      const m = who.get(e.user_id);
      return [csvCell(m?.name ?? e.user_id), csvCell(m?.email ?? ""), ...CSV_COLS.map((c) => csvCell(e[c]))].join(",");
    });
    download(`${base}.csv`, [head.join(","), ...rows].join("\n"), "text/csv");
  }
  return entries.length;
}
