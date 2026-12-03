import { isMatureGenre } from "./mature";
import { getChars, fmtRating, type Entry } from "./entries";
import { langName } from "./anilist";
import type { RecHit } from "./media.functions";
import { titleKey } from "./social";

/*
 * WATCHVERSE "Suggest Me" — a small content-based recommender.
 *  1. Candidates come from TMDB / AniList "if you liked X" lists for your
 *     highest-rated titles (the seeds).
 *  2. Each candidate is scored with a taste profile learned from your library:
 *     genre / language / category affinity (how far above or below your own
 *     average you rate them), genre words in your liked / disliked notes,
 *     character love on the seed, community score, and your "Not interested"s.
 *  3. Your filters (category, language, genre, mood, length) are applied first.
 */

export type Filters = {
  cat: string; // Any | Anime | Series | Movie
  lang: string; // Any | Japanese | …
  genre: string; // Any | Mystery | …
  mood: string; // Any | Feel-good | …
  length: string; // Any | Movie | Short series | Long series
};

/** "Action & Adventure" → ["Action", "Adventure"], "Science Fiction" → ["Sci-Fi"]. */
export function canonGenres(gs: string[] | null | undefined) {
  const out = new Set<string>();
  for (const g of gs ?? []) {
    for (let part of g.split(/\s*&\s*/)) {
      part = part.trim();
      if (/^sci(ence)?[- ]?fi(ction)?$/i.test(part)) part = "Sci-Fi";
      if (part === "Animation" || part === "TV Movie" || part === "Kids") continue;
      if (part) out.add(part);
    }
  }
  return [...out];
}

export const MOODS: Record<string, string[]> = {
  "Feel-good": ["Comedy", "Family", "Romance", "Slice of Life", "Music", "Sports"],
  "Mind-bending": ["Mystery", "Sci-Fi", "Psychological", "Thriller", "Supernatural"],
  Dark: ["Crime", "Thriller", "Horror", "Psychological", "War"],
  "Action-heavy": ["Action", "Adventure", "Mecha", "War"],
  Emotional: ["Drama", "Romance", "Slice of Life"],
};

const GENRE_WORDS = [
  "Action", "Adventure", "Comedy", "Crime", "Drama", "Fantasy", "Horror", "Mystery", "Romance",
  "Sci-Fi", "Thriller", "Psychological", "Supernatural", "Sports", "Music", "War", "Slice of Life", "Mecha",
];

/** Quick-tap tags → the genres they say something about. */
const TAG_GENRES: Record<string, string[]> = {
  "Plot twists": ["Mystery", "Thriller"],
  "Mind games": ["Psychological", "Thriller", "Mystery"],
  "Action scenes": ["Action", "Adventure"],
  Funny: ["Comedy"],
  Emotional: ["Drama"],
  Romance: ["Romance"],
  "World-building": ["Fantasy", "Sci-Fi"],
  "Too dark": ["Horror", "Crime"],
  "Slow pacing": ["Drama", "Slice of Life"],
  "Cringe dialogue": ["Romance"],
  "Bad CGI": ["Action", "Sci-Fi"],
  Confusing: ["Sci-Fi", "Psychological"],
};

type Profile = {
  mean: number;
  genre: Map<string, number>;
  lang: Map<string, number>;
  cat: Map<string, number>;
};

/** Affinity = shrunk average of (rating − your mean) for each genre / language / category. */
export function buildProfile(entries: Entry[]): Profile {
  const rated = entries.filter((e) => e.rating != null);
  const mean = rated.length ? rated.reduce((a, e) => a + Number(e.rating), 0) / rated.length : 7;
  const acc = () => new Map<string, { s: number; n: number }>();
  const g = acc(), l = acc(), c = acc();
  const add = (m: Map<string, { s: number; n: number }>, k: string | null | undefined, v: number) => {
    if (!k) return;
    const x = m.get(k) ?? { s: 0, n: 0 };
    x.s += v;
    x.n += 1;
    m.set(k, x);
  };
  for (const e of rated) {
    const d = Number(e.rating) - mean;
    for (const gg of canonGenres(e.genres)) add(g, gg, d);
    add(l, e.original_language, d);
    add(c, e.category, d);
    // Genre words in your notes nudge that genre up / down.
    const liked = (e.liked_text ?? "").toLowerCase();
    const disliked = (e.disliked_text ?? "").toLowerCase();
    for (const t of e.liked_tags ?? []) for (const gg of TAG_GENRES[t] ?? []) add(g, gg, 1);
    for (const t of e.disliked_tags ?? []) for (const gg of TAG_GENRES[t] ?? []) add(g, gg, -1);
    for (const w of GENRE_WORDS) {
      const lw = w.toLowerCase();
      if (liked.includes(lw)) add(g, w, 1.2);
      if (disliked.includes(lw)) add(g, w, -1.2);
    }
  }
  const shrink = (m: Map<string, { s: number; n: number }>) =>
    new Map([...m.entries()].map(([k, v]) => [k, v.s / (v.n + 2)]));
  return { mean, genre: shrink(g), lang: shrink(l), cat: shrink(c) };
}

export function topGenresFor(p: Profile, n = 3) {
  return [...p.genre.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
}

/** Highest-rated titles to pull recommendations from (character love adds weight). */
export function pickSeeds(entries: Entry[], cat: string) {
  const rated = entries.filter((e) => e.rating != null && e.external_id && e.source !== "manual");
  const weight = (e: Entry) => {
    const love = Math.max(0, ...getChars(e).map((c) => Number(c.love ?? 0)));
    return (Number(e.rating) - 6) / 4 + (love >= 8 ? 0.25 : 0);
  };
  const sorted = [...rated].sort((a, b) => weight(b) - weight(a) || String(b.updated_at).localeCompare(String(a.updated_at)));
  const good = sorted.filter((e) => Number(e.rating) >= 7.5);
  const pool = good.length >= 4 ? good : sorted.slice(0, 8);
  const ani = pool.filter((e) => e.source === "anilist");
  const tm = pool.filter((e) => e.source === "tmdb" && (cat === "Movie" ? e.external_id!.startsWith("movie:") : cat === "Series" ? e.external_id!.startsWith("tv:") : true));
  const pickAni = cat === "Movie" || cat === "Series" ? [] : ani.slice(0, cat === "Anime" ? 12 : 6);
  const pickTm = cat === "Anime" ? [] : tm.slice(0, cat === "Any" ? 10 : 14);
  return [...pickTm, ...pickAni].map((e) => ({ entry: e, weight: Math.max(0.15, weight(e)) }));
}

export type Suggestion = RecHit & {
  score: number;
  match: number;
  why: string;
  seeds: string[];
  category: string;
};

function categoryOf(h: RecHit) {
  if (h.source === "anilist") return "Anime";
  if (h.genres.includes("Animation") && h.originalLanguage === "ja") return "Anime";
  if (h.genres.includes("Documentary")) return "Documentary";
  return h.kind === "tv" ? "Series" : "Movie";
}

function passes(h: RecHit, cat: string, f: Filters) {
  if (f.cat !== "Any" && cat !== f.cat) return false;
  const lang = h.source === "tmdb" ? langName(h.originalLanguage) : h.originalLanguage;
  if (f.lang !== "Any" && lang !== f.lang) return false;
  const gs = canonGenres(h.genres);
  if (isMatureGenre(f.genre)) {
    // Only titles fetched for this 18+ category (they're tagged when discovered).
    if ((h as any).mature !== f.genre) return false;
  } else if (f.genre !== "Any" && !gs.includes(f.genre)) return false;
  if (f.mood !== "Any" && !gs.some((g) => MOODS[f.mood]?.includes(g))) return false;
  const isFilm = h.kind === "movie" || /film/i.test(h.format ?? "");
  if (f.length === "Movie" && !isFilm) return false;
  if (f.length === "Short series" && (isFilm || (h.episodes != null && h.episodes > 13))) return false;
  if (f.length === "Long series" && (isFilm || (h.episodes != null && h.episodes <= 24))) return false;
  return true;
}

export function rankSuggestions({
  bySeed,
  seeds,
  profile,
  exclude,
  rejectedGenres,
  filters,
  limit = 12,
}: {
  bySeed: Record<string, RecHit[]>;
  seeds: { entry: Entry; weight: number; owner?: string | undefined }[];
  profile: Profile;
  exclude: Set<string>;
  rejectedGenres: Map<string, number>;
  filters: Filters;
  limit?: number;
}): Suggestion[] {
  const byId = new Map<string, { hit: RecHit; base: number; from: { title: string; rating: number; owner?: string | undefined; w: number }[] }>();
  for (const s of seeds) {
    const recs = bySeed[s.entry.external_id!] ?? [];
    recs.forEach((h, rank) => {
      if (exclude.has(h.externalId) || exclude.has(titleKey({ external_id: null, title: h.title }))) return;
      const contrib = s.weight * (1 - rank / 20);
      const cur = byId.get(h.externalId) ?? { hit: h, base: 0, from: [] };
      cur.base += contrib;
      cur.from.push({ title: s.entry.title, rating: Number(s.entry.rating), owner: s.owner, w: contrib });
      byId.set(h.externalId, cur);
    });
  }
  const out: Suggestion[] = [];
  for (const { hit, base, from } of byId.values()) {
    const category = categoryOf(hit);
    if (!passes(hit, category, filters)) continue;
    const gs = canonGenres(hit.genres);
    const gAff = gs.length ? gs.reduce((a, g) => a + (profile.genre.get(g) ?? 0), 0) / gs.length : 0;
    const lang = hit.source === "tmdb" ? langName(hit.originalLanguage) : hit.originalLanguage;
    const lAff = lang ? (profile.lang.get(lang) ?? 0) : 0;
    const cAff = profile.cat.get(category) ?? 0;
    const q = hit.quality != null ? (hit.quality - 6.5) * 0.15 : 0;
    const rej = gs.reduce((a, g) => a + Math.min(3, rejectedGenres.get(g) ?? 0), 0) * 0.12;
    const score = base + 0.8 * gAff + 0.4 * lAff + 0.3 * cAff + q - rej;
    const top = [...from].sort((a, b) => b.w - a.w).slice(0, 2);
    const because = top
      .map((t) => (t.owner ? `${t.owner} loved ${t.title}` : `you rated ${t.title} ${fmtRating(t.rating)}`))
      .join(" and ");
    const liked = gs.filter((g) => (profile.genre.get(g) ?? 0) > 0.15).slice(0, 2);
    const why =
      `Because ${because}` +
      (from.length > 2 ? ` (+${from.length - 2} more of your favourites)` : "") +
      (liked.length ? ` — ${liked.join(" and ")}, which you rate highly.` : ".");
    out.push({ ...hit, score, match: 0, why: why.charAt(0).toUpperCase() + why.slice(1), seeds: from.map((f) => f.title), category });
  }
  out.sort((a, b) => b.score - a.score);
  const best = out[0]?.score ?? 1;
  const worst = out[Math.min(out.length, limit) - 1]?.score ?? 0;
  return out.slice(0, limit).map((s) => ({
    ...s,
    match: Math.round(72 + 25 * ((s.score - worst) / Math.max(0.0001, best - worst))),
  }));
}

/* ---------- Fallback: rank well-reviewed "discover" titles against your taste ---------- */

type Discovered = RecHit & { imdbRating?: number | null; imdbVotes?: number | null; rottenTomatoes?: string | null; votes?: number | null };

const fmtVotes = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));

export function rankDiscover({
  hits,
  profile,
  exclude,
  rejectedGenres,
  filters,
  limit = 12,
}: {
  hits: Discovered[];
  profile: Profile;
  exclude: Set<string>;
  rejectedGenres: Map<string, number>;
  filters: Filters;
  limit?: number;
}): Suggestion[] {
  const seen = new Set<string>();
  const out: Suggestion[] = [];
  for (const h of hits) {
    if (seen.has(h.externalId)) continue;
    seen.add(h.externalId);
    if (exclude.has(h.externalId) || exclude.has(titleKey({ external_id: null, title: h.title }))) continue;
    const category = categoryOf(h);
    // Discover already applied the genre/length filters at the source; keep category + language strict.
    if (filters.cat !== "Any" && category !== filters.cat) continue;
    const lang = h.source === "tmdb" ? langName(h.originalLanguage) : h.originalLanguage;
    if (filters.lang !== "Any" && lang !== filters.lang) continue;
    const gs = canonGenres(h.genres);
    const gAff = gs.length ? gs.reduce((a, g) => a + (profile.genre.get(g) ?? 0), 0) / gs.length : 0;
    const lAff = lang ? (profile.lang.get(lang) ?? 0) : 0;
    const critic = h.imdbRating ?? h.quality ?? 6.5;
    const rej = gs.reduce((a, g) => a + Math.min(3, rejectedGenres.get(g) ?? 0), 0) * 0.12;
    const score = (critic - 6.5) * 0.6 + 0.8 * gAff + 0.3 * lAff - rej;
    const proof = h.imdbRating
      ? `IMDb ${h.imdbRating.toFixed(1)}${h.imdbVotes ? ` from ${fmtVotes(h.imdbVotes)} votes` : ""}${h.rottenTomatoes ? `, ${h.rottenTomatoes} on Rotten Tomatoes` : ""}`
      : h.quality
        ? `${h.quality.toFixed(1)}/10 from ${h.source === "anilist" ? "AniList fans" : `${fmtVotes(h.votes ?? 0)} TMDB reviewers`}`
        : "well reviewed";
    const liked = gs.filter((g) => (profile.genre.get(g) ?? 0) > 0.15).slice(0, 2);
    const why =
      `Top-rated pick (${proof}).` +
      (liked.length ? ` It's ${liked.join(" and ")}, which you rate highly.` : " Nothing like it in your library yet — a fresh one to try.");
    out.push({ ...h, score, match: 0, why, seeds: [], category });
  }
  out.sort((a, b) => b.score - a.score);
  const best = out[0]?.score ?? 1;
  const worst = out[Math.min(out.length, limit) - 1]?.score ?? 0;
  return out.slice(0, limit).map((s) => ({
    ...s,
    match: Math.round(65 + 25 * ((s.score - worst) / Math.max(0.0001, best - worst))),
  }));
}
