import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { aniListCharacters, searchAniList } from "./anilist";
import { tmdbDetails } from "./media.functions";
import { getChars, fmtRating, type Entry, type FavouriteCharacter } from "./entries";

export type CastMember = { name: string; image_url: string | null; source_id: string };

/** "Steve Rogers / Captain America" → ["steve rogers", "captain america"]. */
export function nameKeys(name: string) {
  return name
    .split(/\s*\/\s*|\s+\(|\)/)
    .map((p) => p.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 1 && p !== "voice" && p !== "uncredited");
}

/** Short display name: prefer the hero name in "Steve Rogers / Captain America". */
export function displayName(name: string) {
  const parts = name.split(/\s*\/\s*/).filter(Boolean);
  return parts.length > 1 ? parts[parts.length - 1]! : name;
}

export type HallCharacter = {
  key: string;
  name: string;
  img: string | null;
  love: number | null;
  /** Ranking score: character love when set, else the best title rating. */
  score: number;
  titles: { id: string; title: string; rating: number | null; category: string }[];
};

/** Merge favourite characters across all titles (Cap in 3 films = one figure). */
export function hallCharacters(entries: Entry[]): HallCharacter[] {
  const out: HallCharacter[] = [];
  const index = new Map<string, HallCharacter>();
  for (const e of entries) {
    for (const c of getChars(e)) {
      const keys = nameKeys(c.name);
      let hc = keys.map((k) => index.get(k)).find(Boolean);
      if (!hc) {
        hc = { key: keys[0] ?? c.name, name: displayName(c.name), img: c.image_url ?? null, love: null, score: 0, titles: [] };
        out.push(hc);
      }
      for (const k of keys) index.set(k, hc);
      if (!hc.img && c.image_url) hc.img = c.image_url;
      if (c.love != null) hc.love = Math.max(hc.love ?? 0, Number(c.love));
      if (!hc.titles.some((t) => t.id === e.id))
        hc.titles.push({ id: e.id, title: e.title, rating: e.rating == null ? null : Number(e.rating), category: e.category });
    }
  }
  for (const hc of out) {
    const best = Math.max(0, ...hc.titles.map((t) => t.rating ?? 0));
    hc.score = hc.love ?? best;
  }
  return out.sort((a, b) => b.score - a.score || b.titles.length - a.titles.length);
}

export function whyLine(hc: HallCharacter) {
  const first = hc.titles[0];
  const more = hc.titles.length > 1 ? ` and ${hc.titles.length - 1} more` : "";
  if (hc.love != null) return `you love them ${fmtRating(hc.love)}/10 — from ${first?.title ?? "your library"}${more}`;
  return `you rated ${first?.title ?? "their title"} ${fmtRating(first?.rating)}${more}`;
}

const normT = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Characters for an animated title that came from TMDB: TMDB only knows the
 * voice actors, so look the show up on AniList and use its character art.
 * Falls back to character names without any (voice actor) photos.
 */
export async function animatedCharacters(title: string, tmdbChars: CastMember[]): Promise<CastMember[]> {
  try {
    const hits = await searchAniList(title);
    const want = normT(title);
    const hit = hits.find((h) => normT(h.title) === want) ?? hits.find((h) => normT(h.title).includes(want) || want.includes(normT(h.title))) ?? hits[0];
    if (hit) {
      const chars = await aniListCharacters(Number(hit.externalId.replace("anilist:", "")));
      if (chars.length) return chars;
    }
  } catch {}
  return tmdbChars.map((c) => ({ ...c, image_url: null }));
}

/** Load the cast for one library entry — characters only, never voice actors. */
export async function castFor(e: Pick<Entry, "source" | "external_id" | "title" | "category">): Promise<CastMember[]> {
  if (!e.external_id) return [];
  if (e.source === "anilist") {
    const id = Number(e.external_id.replace("anilist:", ""));
    return Number.isFinite(id) ? aniListCharacters(id) : [];
  }
  if (e.source === "tmdb") {
    const d = await tmdbDetails({ data: { externalId: e.external_id } });
    if (!d) return [];
    if (d.animated || e.category === "Anime") return animatedCharacters(e.title, d.characters);
    return d.characters.map(({ voice: _v, ...c }) => c);
  }
  return [];
}

// ---------- Check-in queue ----------

const DISMISS_KEY = "wv_checkin_dismissed";
export function getDismissed(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(DISMISS_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}
export function dismiss(id: string | string[]) {
  try {
    const s = getDismissed();
    for (const x of Array.isArray(id) ? id : [id]) s.add(x);
    localStorage.setItem(DISMISS_KEY, JSON.stringify([...s].slice(-2000)));
  } catch {}
}

const PAUSE_KEY = "wv_checkin_paused_until";
export function pausedUntil(): number {
  try {
    return Number(localStorage.getItem(PAUSE_KEY) ?? 0);
  } catch {
    return 0;
  }
}
export function pauseCheckIns(days: number) {
  try {
    localStorage.setItem(PAUSE_KEY, String(Date.now() + days * 864e5));
  } catch {}
}

/** Only titles you rated at least this high get "who stood out?" questions. */
export const PICK_MIN_RATING = 8.5;

export type CheckIn =
  | { id: string; kind: "love"; character: HallCharacter }
  | { id: string; kind: "pick"; entry: Entry };

/**
 * What to ask next, based on patterns in the library:
 * 1. Characters you picked in 2+ titles but never gave a love score.
 * 2. Titles you rated 8.5+ with no favourite picked yet — best first.
 * 3. Any remaining favourite without a love score.
 */
export function checkInQueue(entries: Entry[], dismissed: Set<string>): CheckIn[] {
  const hall = hallCharacters(entries);
  const q: CheckIn[] = [];
  for (const hc of hall)
    if (hc.love == null && hc.titles.length > 1 && !dismissed.has("love:" + hc.key))
      q.push({ id: "love:" + hc.key, kind: "love", character: hc });
  const picks = entries
    .filter(
      (e) =>
        e.rating != null &&
        Number(e.rating) >= PICK_MIN_RATING &&
        getChars(e).length === 0 &&
        e.source !== "manual" &&
        e.external_id &&
        !dismissed.has("pick:" + e.id),
    )
    .sort((a, b) => Number(b.rating) - Number(a.rating));
  for (const e of picks) q.push({ id: "pick:" + e.id, kind: "pick", entry: e });
  for (const hc of hall)
    if (hc.love == null && hc.titles.length === 1 && !dismissed.has("love:" + hc.key))
      q.push({ id: "love:" + hc.key, kind: "love", character: hc });
  return q;
}

/** Character names the user wrote about in "What I liked" for this title. */
export function mentionedIn(e: Pick<Entry, "liked_text">, cast: CastMember[]) {
  const text = (e.liked_text ?? "").toLowerCase();
  if (!text) return new Set<string>();
  const hits = new Set<string>();
  for (const c of cast) {
    for (const k of nameKeys(c.name)) {
      const parts = k.split(" ");
      // full name, or a distinctive single word (≥4 letters) like "light", "loki"
      if (text.includes(k) || parts.some((p) => p.length >= 4 && new RegExp(`\\b${p}\\b`).test(text))) {
        hits.add(c.name);
        break;
      }
    }
  }
  return hits;
}

// ---------- Mutations ----------

export function useCharacterActions(entries: Entry[]) {
  const qc = useQueryClient();
  const done = () => {
    qc.invalidateQueries({ queryKey: ["entries"] });
    qc.invalidateQueries({ queryKey: ["entry"] });
  };

  /** Add favourites (with love scores) to one entry, merging with what's there. */
  const addToEntry = useMutation({
    mutationFn: async ({ entryId, picks }: { entryId: string; picks: FavouriteCharacter[] }) => {
      const e = entries.find((x) => x.id === entryId);
      const current = e ? getChars(e) : [];
      const merged = [...current];
      for (const p of picks) {
        const i = merged.findIndex((m) => m.name === p.name);
        if (i >= 0) merged[i] = { ...merged[i]!, ...p };
        else merged.push(p);
      }
      const { error } = await supabase
        .from("entries")
        .update({ favourite_characters: merged as unknown as never })
        .eq("id", entryId);
      if (error) throw error;
    },
    onSuccess: done,
  });

  /** Set the love score for a merged character in every title it appears in. */
  const setLove = useMutation({
    mutationFn: async ({ character, love }: { character: HallCharacter; love: number | null }) => {
      const keys = new Set(nameKeys(character.name).concat(character.key));
      for (const t of character.titles) {
        const e = entries.find((x) => x.id === t.id);
        if (!e) continue;
        const chars = getChars(e).map((c) =>
          nameKeys(c.name).some((k) => keys.has(k)) ? { ...c, love } : c,
        );
        const { error } = await supabase
          .from("entries")
          .update({ favourite_characters: chars as unknown as never })
          .eq("id", e.id);
        if (error) throw error;
      }
    },
    onSuccess: done,
  });

  return { addToEntry, setLove };
}
