/* Import entries from a WATCHVERSE export (JSON or CSV) or a simple spreadsheet.
   Duplicates (same title / same TMDB-AniList id) are skipped, never doubled. */
import { supabase } from "@/integrations/supabase/client";
import type { Json, TablesInsert } from "@/integrations/supabase/types";
import { CATEGORIES, STATUSES, type Entry } from "@/lib/entries";

type Row = TablesInsert<"entries">;

/** Same rule as the database's no-duplicates index. */
export function dupKey(e: { external_id?: string | null; title?: string | null }) {
  return e.external_id ? e.external_id : "t:" + String(e.title ?? "").trim().toLowerCase();
}

/** RFC-4180-ish CSV parser (quotes, doubled quotes, commas and newlines inside quotes). */
export function parseCsv(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  const t = text.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i]!;
    if (q) {
      if (ch === '"' && t[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && t[i + 1] === "\n") i++;
      row.push(cell);
      if (row.some((c) => c.trim() !== "")) out.push(row);
      row = [];
      cell = "";
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim() !== "")) out.push(row);
  return out;
}

const ALIASES: Record<string, string> = {
  name: "title",
  "title name": "title",
  type: "category",
  kind: "category",
  language: "original_language",
  lang: "original_language",
  score: "rating",
  "my rating": "rating",
  rating10: "rating",
  liked: "liked_text",
  disliked: "disliked_text",
  notes: "liked_text",
  started: "started_at",
  finished: "finished_at",
  "date watched": "finished_at",
};

const ARRAY_COLS = new Set(["genres", "tags", "liked_tags", "disliked_tags"]);
const INT_COLS = new Set(["year", "season", "episode", "total_episodes", "runtime_minutes", "rewatch_count"]);
const TEXT_COLS = new Set([
  "title", "external_id", "source", "poster_url", "backdrop_url", "category", "format", "original_language",
  "watched_in", "status", "liked_text", "disliked_text", "spoiler_notes", "platform", "started_at", "finished_at",
]);
const JSON_COLS = new Set(["sub_ratings", "favourite_characters"]);

function pickCategory(v: string): string {
  const s = v.trim().toLowerCase();
  if (!s) return "Movie";
  if (/anime/.test(s)) return "Anime";
  if (/series|show|tv|season|drama|k-?drama/.test(s)) return "Series";
  if (/doc/.test(s)) return "Documentary";
  if (/movie|film/.test(s)) return "Movie";
  return (CATEGORIES as readonly string[]).find((c) => c.toLowerCase() === s) ?? "Other";
}
function pickStatus(v: string): string {
  const s = v.trim().toLowerCase();
  if (!s) return "Completed";
  if (/plan|later|want/.test(s)) return "Plan to watch";
  if (/re-?watch/.test(s)) return "Rewatching";
  if (/watching|progress|current/.test(s)) return "Watching";
  if (/hold|pause/.test(s)) return "On hold";
  if (/drop/.test(s)) return "Dropped";
  return (STATUSES as readonly string[]).find((x) => x.toLowerCase() === s) ?? "Completed";
}
function isoDate(v: string): string | null {
  const s = v.trim();
  if (!s) return null;
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s); // dd/mm/yyyy (India style)
  if (m) return `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
  const d = new Date(s);
  return isNaN(+d) ? null : d.toISOString().slice(0, 10);
}

/** Turn one loose record (from CSV or JSON) into a clean insert row, or null if it has no title. */
export function normalise(raw: Record<string, unknown>, userId: string): Row | null {
  const r: Record<string, unknown> = {};
  for (const [k0, v] of Object.entries(raw)) {
    const k = k0.trim().toLowerCase().replace(/\s+/g, " ");
    r[ALIASES[k] ?? k.replace(/ /g, "_")] = v;
  }
  const title = String(r["title"] ?? "").trim();
  if (!title) return null;
  const row: Record<string, unknown> = { user_id: userId, title };
  for (const [k, v] of Object.entries(r)) {
    if (v == null || v === "" || k === "title") continue;
    if (ARRAY_COLS.has(k)) {
      row[k] = Array.isArray(v) ? v.map(String) : String(v).split(/[;|]/).map((x) => x.trim()).filter(Boolean);
    } else if (INT_COLS.has(k)) {
      const n = parseInt(String(v), 10);
      if (Number.isFinite(n)) row[k] = n;
    } else if (k === "rating") {
      let n = parseFloat(String(v).replace(",", "."));
      if (/\/\s*5\b/.test(String(v))) n *= 2; // "4/5" → 8
      if (Number.isFinite(n)) row[k] = Math.max(0, Math.min(10, Math.round(n * 10) / 10));
    } else if (k === "hidden_from_friends") {
      row[k] = v === true || /^(true|yes|1)$/i.test(String(v));
    } else if (JSON_COLS.has(k)) {
      try {
        row[k] = (typeof v === "string" ? JSON.parse(v) : v) as Json;
      } catch {}
    } else if (TEXT_COLS.has(k)) {
      row[k] = String(v);
    }
  }
  if (row["watched_in"]) {
    const w = String(row["watched_in"]).toLowerCase();
    row["watched_in"] = w.startsWith("sub") ? "Sub" : w.startsWith("dub") ? "Dub" : w.startsWith("orig") ? "Original" : null;
  }
  row["category"] = pickCategory(String(row["category"] ?? ""));
  row["status"] = pickStatus(String(row["status"] ?? ""));
  for (const d of ["started_at", "finished_at"]) if (row[d]) row[d] = isoDate(String(row[d]));
  if (!row["source"]) {
    const pre = String(row["external_id"] ?? "").split(":")[0];
    row["source"] = pre === "movie" || pre === "tv" ? "tmdb" : pre === "anilist" ? "anilist" : "manual";
  }
  return row as Row;
}

export type ImportPlan = { rows: Row[]; skippedDup: string[]; skippedBad: number; format: string };

export function planImport(text: string, fileName: string, userId: string, existing: Entry[]): ImportPlan {
  let records: Record<string, unknown>[] = [];
  let format = "CSV";
  const trimmed = text.trim();
  if (fileName.toLowerCase().endsWith(".json") || trimmed.startsWith("[") || trimmed.startsWith("{")) {
    format = "JSON";
    const j = JSON.parse(trimmed);
    const arr = Array.isArray(j) ? j : Array.isArray(j?.titles) ? j.titles : Array.isArray(j?.entries) ? j.entries : [];
    records = arr.filter((x: unknown) => x && typeof x === "object");
    // Taste-profile export uses "type: Movie / Film"
    records = records.map((x) =>
      typeof x["type"] === "string" && !x["category"] ? { ...x, category: String(x["type"]).split("/")[0], format: String(x["type"]).split("/")[1]?.trim() } : x,
    );
  } else {
    const grid = parseCsv(text);
    const [head, ...body] = grid;
    if (!head) return { rows: [], skippedDup: [], skippedBad: 0, format };
    records = body.map((cells) => Object.fromEntries(head.map((h, i) => [h, cells[i] ?? ""])));
  }
  const seen = new Set(existing.map(dupKey));
  const rows: Row[] = [];
  const skippedDup: string[] = [];
  let skippedBad = 0;
  for (const rec of records) {
    // never trust ids / owners from a file
    const { id: _i, user_id: _u, created_at: _c, updated_at: _up, type: _t, ...rest } = rec as Record<string, unknown>;
    const row = normalise(rest, userId);
    if (!row) {
      skippedBad++;
      continue;
    }
    const k = dupKey(row);
    if (seen.has(k)) {
      skippedDup.push(row.title);
      continue;
    }
    seen.add(k);
    rows.push(row);
  }
  return { rows, skippedDup, skippedBad, format };
}

/** Insert in chunks; if a chunk hits the duplicate guard, fall back to one-by-one. */
export async function runImport(rows: Row[], onProgress?: (done: number) => void) {
  let added = 0;
  let dup = 0;
  const failed: string[] = [];
  for (let i = 0; i < rows.length; i += 50) {
    const chunk = rows.slice(i, i + 50);
    const { error } = await supabase.from("entries").insert(chunk);
    if (!error) added += chunk.length;
    else {
      for (const r of chunk) {
        const { error: e1 } = await supabase.from("entries").insert(r);
        if (!e1) added++;
        else if (e1.code === "23505") dup++;
        else failed.push(r.title);
      }
    }
    onProgress?.(Math.min(rows.length, i + chunk.length));
  }
  return { added, dup, failed };
}
