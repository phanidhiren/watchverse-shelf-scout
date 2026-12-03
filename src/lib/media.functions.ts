import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { UNIVERSES, normTitle, type UItem } from "./universes";
import { MATURE_TMDB_KEYWORDS } from "./mature";

/*
 * TMDB + OMDb lookups run on the server so TMDB_API_KEY / OMDB_API_KEY
 * (Lovable project secrets) never reach the browser.
 */

export type TmdbHit = {
  source: "tmdb";
  externalId: string; // "movie:123" | "tv:456"
  title: string;
  year: number | null;
  kind: "movie" | "tv";
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string;
  originalLanguage: string | null;
};

export type TmdbDetails = {
  genres: string[];
  originalLanguage: string | null;
  imdbId: string | null;
  totalEpisodes: number | null;
  totalSeasons: number | null;
  runtime: number | null;
  backdropUrl: string | null;
  posterUrl: string | null;
  characters: { name: string; image_url: string | null; source_id: string; voice?: boolean }[];
  /** Animated title — TMDB "cast" is voice actors, not the characters. */
  animated: boolean;
};

export type ExternalRatings = {
  imdbRating: string | null;
  imdbVotes: string | null;
  rottenTomatoes: string | null;
  metascore: string | null;
};

const IMG = "https://image.tmdb.org/t/p";

/** Per-season entries store "tv:84958:s2"; TMDB only knows the show id "tv:84958". */
function baseTmdbId(id: unknown) {
  const m = /^(movie|tv):(\d+)(?::s\d+)?$/.exec(String(id ?? ""));
  return m ? `${m[1]}:${m[2]}` : null;
}

function tmdbKey() {
  const key = process.env["TMDB_API_KEY"];
  if (!key) throw new Error("TMDB_KEY_MISSING");
  return key;
}

async function tmdb(path: string, params: Record<string, string> = {}) {
  const url = new URL(`https://api.themoviedb.org/3${path}`);
  url.searchParams.set("api_key", tmdbKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url);
  if (res.status === 401) throw new Error("TMDB_KEY_INVALID");
  if (!res.ok) throw new Error(`TMDB_ERROR_${res.status}`);
  return res.json();
}

export const tmdbSearch = createServerFn({ method: "GET" })
  .validator((d: { q: string }) => ({ q: String(d?.q ?? "").slice(0, 120) }))
  .handler(async ({ data }): Promise<{ ok: true; hits: TmdbHit[] } | { ok: false; reason: string }> => {
    if (data.q.trim().length < 2) return { ok: true, hits: [] };
    try {
      const json = await tmdb("/search/multi", { query: data.q, include_adult: "false", page: "1" });
      const hits: TmdbHit[] = (json.results ?? [])
        .filter((r: any) => r.media_type === "movie" || r.media_type === "tv")
        .slice(0, 8)
        .map((r: any) => {
          const date: string = r.release_date || r.first_air_date || "";
          return {
            source: "tmdb" as const,
            externalId: `${r.media_type}:${r.id}`,
            title: r.title || r.name || "Untitled",
            year: date ? Number(date.slice(0, 4)) : null,
            kind: r.media_type,
            posterUrl: r.poster_path ? `${IMG}/w342${r.poster_path}` : null,
            backdropUrl: r.backdrop_path ? `${IMG}/w1280${r.backdrop_path}` : null,
            overview: r.overview ?? "",
            originalLanguage: r.original_language ?? null,
          };
        });
      return { ok: true, hits };
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : "TMDB_ERROR" };
    }
  });

export const tmdbDetails = createServerFn({ method: "GET" })
  .validator((d: { externalId: string }) => {
    const m = /^(movie|tv):(\d+)$/.exec(baseTmdbId(d?.externalId) ?? "");
    if (!m) throw new Error("Bad id");
    return { kind: m[1] as "movie" | "tv", id: m[2] };
  })
  .handler(async ({ data }): Promise<TmdbDetails | null> => {
    try {
      const append = data.kind === "tv" ? "external_ids,aggregate_credits" : "credits";
      const j = await tmdb(`/${data.kind}/${data.id}`, { append_to_response: append });
      const cast: any[] =
        data.kind === "tv" ? (j.aggregate_credits?.cast ?? []) : (j.credits?.cast ?? []);
      const animated = (j.genres ?? []).some((g: any) => g.name === "Animation");
      const characters = cast
        .slice(0, 16)
        .map((c: any) => {
          const raw: string = (data.kind === "tv" ? c.roles?.[0]?.character : c.character) || "";
          const voice = animated || /\(voice\)/i.test(raw);
          const name = raw.replace(/\s*\((voice|uncredited|archive footage)\)/gi, "").trim();
          return {
            name,
            // Never show a voice actor's photo as the character.
            image_url: !voice && c.profile_path ? `${IMG}/w300${c.profile_path}` : null,
            source_id: `tmdb-person:${c.id}`,
            voice,
          };
        })
        .filter((c: any) => c.name && !/^(himself|herself|themselves|self|narrator)$/i.test(c.name));
      return {
        genres: (j.genres ?? []).map((g: any) => g.name),
        originalLanguage: j.original_language ?? null,
        imdbId: data.kind === "movie" ? (j.imdb_id ?? null) : (j.external_ids?.imdb_id ?? null),
        totalEpisodes: data.kind === "tv" ? (j.number_of_episodes ?? null) : null,
        totalSeasons: data.kind === "tv" ? (j.number_of_seasons ?? null) : null,
        runtime: data.kind === "movie" ? (j.runtime ?? null) : (j.episode_run_time?.[0] ?? null),
        backdropUrl: j.backdrop_path ? `${IMG}/w1280${j.backdrop_path}` : null,
        posterUrl: j.poster_path ? `${IMG}/w342${j.poster_path}` : null,
        characters,
        animated,
      };
    } catch {
      return null;
    }
  });

/** IMDb / Rotten Tomatoes / Metascore via OMDb, looked up by IMDb id. */
export const externalRatings = createServerFn({ method: "GET" })
  .validator((d: { imdbId?: string | null; tmdbExternalId?: string | null }) => ({
    imdbId: d?.imdbId && /^tt\d+$/.test(d.imdbId) ? d.imdbId : null,
    tmdbExternalId: baseTmdbId(d?.tmdbExternalId),
  }))
  .handler(async ({ data }): Promise<ExternalRatings | null> => {
    const omdbKey = process.env["OMDB_API_KEY"];
    if (!omdbKey) return null;
    let imdbId = data.imdbId;
    try {
      if (!imdbId && data.tmdbExternalId) {
        const [kind, id] = data.tmdbExternalId.split(":");
        const ext = await tmdb(`/${kind}/${id}/external_ids`);
        imdbId = ext.imdb_id ?? null;
      }
      if (!imdbId) return null;
      const url = new URL("https://www.omdbapi.com/");
      url.searchParams.set("i", imdbId);
      url.searchParams.set("apikey", omdbKey);
      const res = await fetch(url);
      if (!res.ok) return null;
      const j = await res.json();
      if (j.Response === "False") return null;
      const rt = (j.Ratings ?? []).find((r: any) => r.Source === "Rotten Tomatoes")?.Value ?? null;
      const clean = (v: unknown) => (typeof v === "string" && v !== "N/A" ? v : null);
      return {
        imdbRating: clean(j.imdbRating),
        imdbVotes: clean(j.imdbVotes),
        rottenTomatoes: rt,
        metascore: clean(j.Metascore),
      };
    } catch {
      return null;
    }
  });

export type RecHit = {
  source: "tmdb" | "anilist";
  externalId: string;
  title: string;
  year: number | null;
  kind: "movie" | "tv" | "anime";
  format: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  genres: string[];
  originalLanguage: string | null;
  episodes: number | null;
  runtime: number | null;
  quality: number | null; // 0–10 community score
};

let genreCache: Map<number, string> | null = null;
async function tmdbGenres() {
  if (genreCache) return genreCache;
  const [m, t] = await Promise.all([tmdb("/genre/movie/list"), tmdb("/genre/tv/list")]);
  genreCache = new Map<number, string>();
  for (const g of [...(m.genres ?? []), ...(t.genres ?? [])]) genreCache.set(g.id, g.name);
  return genreCache;
}

/** "If you liked X…" recommendations for several TMDB seeds in one call. */
export const tmdbRecommendations = createServerFn({ method: "POST" })
  .validator((d: { ids: string[] }) => ({
    ids: [...new Set((Array.isArray(d?.ids) ? d.ids : []).map(baseTmdbId).filter((x): x is string => !!x))].slice(0, 14),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; bySeed: Record<string, RecHit[]> }> => {
    try {
      const genres = await tmdbGenres();
      const bySeed: Record<string, RecHit[]> = {};
      await Promise.all(
        data.ids.map(async (seed) => {
          const [kind, id] = seed.split(":") as ["movie" | "tv", string];
          try {
            const j = await tmdb(`/${kind}/${id}/recommendations`, { page: "1" });
            bySeed[seed] = (j.results ?? []).slice(0, 14).map((r: any): RecHit => {
              const k = (r.media_type === "tv" || r.media_type === "movie" ? r.media_type : kind) as "movie" | "tv";
              const date: string = r.release_date || r.first_air_date || "";
              return {
                source: "tmdb",
                externalId: `${k}:${r.id}`,
                title: r.title || r.name || "Untitled",
                year: date ? Number(date.slice(0, 4)) : null,
                kind: k,
                format: k === "tv" ? "TV series" : "Film",
                posterUrl: r.poster_path ? `${IMG}/w342${r.poster_path}` : null,
                backdropUrl: r.backdrop_path ? `${IMG}/w1280${r.backdrop_path}` : null,
                genres: (r.genre_ids ?? []).map((g: number) => genres.get(g)).filter(Boolean),
                originalLanguage: r.original_language ?? null,
                episodes: null,
                runtime: null,
                quality: typeof r.vote_average === "number" && r.vote_count > 50 ? r.vote_average : null,
              };
            });
          } catch {
            bySeed[seed] = [];
          }
        }),
      );
      return { ok: true, bySeed };
    } catch {
      return { ok: false, bySeed: {} };
    }
  });

// ---------- Where to watch (TMDB watch providers, data by JustWatch) ----------

export type WatchOffer = {
  type: "free" | "ads" | "flatrate" | "rent" | "buy";
  name: string;
  logo: string | null;
  providerId: number;
};
export type WatchInfo = { link: string | null; offers: WatchOffer[] };

const watchCache = new Map<string, { at: number; info: WatchInfo }>();
const WATCH_TTL = 6 * 60 * 60 * 1000;

async function resolveTmdbId(it: { externalId: string; title: string; year: number | null; kind: string }) {
  const m = /^(movie|tv):(\d+)$/.exec(baseTmdbId(it.externalId) ?? "");
  if (m) return { kind: m[1] as "movie" | "tv", id: m[2]! };
  // AniList titles: find the same show on TMDB by name (and year when we have it).
  const kind: "movie" | "tv" = /movie|film/i.test(it.kind) ? "movie" : "tv";
  const params: Record<string, string> = { query: it.title, include_adult: "false", page: "1" };
  if (it.year) params[kind === "tv" ? "first_air_date_year" : "year"] = String(it.year);
  let j = await tmdb(`/search/${kind}`, params);
  if (!(j.results ?? []).length && it.year) j = await tmdb(`/search/${kind}`, { query: it.title, include_adult: "false" });
  const hit = (j.results ?? [])[0];
  return hit ? { kind, id: String(hit.id) } : null;
}

export const watchProviders = createServerFn({ method: "POST" })
  .validator((d: { items: { externalId: string; title: string; year: number | null; kind: string }[]; region?: string }) => ({
    region: /^[A-Z]{2}$/.test(String(d?.region ?? "")) ? String(d.region) : "IN",
    items: (Array.isArray(d?.items) ? d.items : []).slice(0, 24).map((x) => ({
      externalId: String(x?.externalId ?? "").slice(0, 40),
      title: String(x?.title ?? "").slice(0, 200),
      year: typeof x?.year === "number" ? x.year : null,
      kind: String(x?.kind ?? "").slice(0, 20),
    })),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; byId: Record<string, WatchInfo> }> => {
    const byId: Record<string, WatchInfo> = {};
    try {
      tmdbKey();
    } catch {
      return { ok: false, byId };
    }
    await Promise.all(
      data.items.map(async (it) => {
        const ck = `${data.region}|${it.externalId}`;
        const hit = watchCache.get(ck);
        if (hit && Date.now() - hit.at < WATCH_TTL) {
          byId[it.externalId] = hit.info;
          return;
        }
        try {
          const ref = await resolveTmdbId(it);
          if (!ref) {
            byId[it.externalId] = { link: null, offers: [] };
            return;
          }
          const j = await tmdb(`/${ref.kind}/${ref.id}/watch/providers`);
          const r = j.results?.[data.region] ?? {};
          const offers: WatchOffer[] = [];
          for (const type of ["free", "ads", "flatrate", "rent", "buy"] as const) {
            for (const p of r[type] ?? []) {
              offers.push({
                type,
                name: String(p.provider_name ?? ""),
                logo: p.logo_path ? `${IMG}/w92${p.logo_path}` : null,
                providerId: Number(p.provider_id),
              });
            }
          }
          const info = { link: r.link ?? null, offers };
          watchCache.set(ck, { at: Date.now(), info });
          byId[it.externalId] = info;
        } catch {
          byId[it.externalId] = { link: null, offers: [] };
        }
      }),
    );
    return { ok: true, byId };
  });


// ---------- Fill in missing posters & details for your own entries ----------

const LANG_CODE: Record<string, string> = {
  english: "en", japanese: "ja", telugu: "te", hindi: "hi", tamil: "ta", malayalam: "ml", kannada: "kn",
  korean: "ko", chinese: "zh", spanish: "es", french: "fr", german: "de", italian: "it", portuguese: "pt",
  russian: "ru", thai: "th", turkish: "tr",
};

/** Search TMDB for one entry: title (and any "(alt title)" in brackets), year ±1, original language, movie vs tv. */
async function findOnTmdb(e: { title: string; year: number | null; category: string; original_language: string | null }) {
  const kind: "movie" | "tv" = e.category === "Movie" ? "movie" : "tv";
  const lang = e.original_language ? (LANG_CODE[e.original_language.toLowerCase()] ?? e.original_language.toLowerCase()) : null;
  const queries = [e.title.replace(/\s*\(.*?\)\s*/g, " ").trim(), ...[...e.title.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]!.trim())]
    .filter((q) => q && !/^season\s*\d+$/i.test(q));
  for (const q of queries) {
    const j = await tmdb(`/search/${kind}`, { query: q, include_adult: "false" });
    const res: any[] = j.results ?? [];
    const yearOf = (r: any) => Number(String(r.release_date || r.first_air_date || "").slice(0, 4)) || null;
    const score = (r: any) => {
      let sc = Math.min(r.popularity ?? 0, 50) / 50;
      if (lang && r.original_language === lang) sc += 3;
      const y = yearOf(r);
      if (e.year && y) sc += y === e.year ? 3 : Math.abs(y - e.year) === 1 ? 1.5 : -2;
      const name = String(r.title || r.name || "").toLowerCase();
      const orig = String(r.original_title || r.original_name || "").toLowerCase();
      if (name === q.toLowerCase() || orig === q.toLowerCase()) sc += 1;
      return sc;
    };
    const best = res.map((r) => ({ r, sc: score(r) })).sort((a, b) => b.sc - a.sc)[0];
    // Require the language or the year to agree, so we don't attach a random poster.
    if (best && best.sc >= 3) return { kind, id: String(best.r.id) };
  }
  return null;
}

export const fillMissingDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; filled: string[]; notFound: string[]; reason?: string }> => {
    try {
      tmdbKey();
    } catch {
      return { ok: false, filled: [], notFound: [], reason: "TMDB_KEY_MISSING" };
    }
    const sb = context.supabase;
    const { data: rows, error } = await sb
      .from("entries")
      .select("id, title, year, category, original_language, external_id, source, genres, runtime_minutes, total_episodes, poster_url")
      .eq("user_id", context.userId)
      .is("poster_url", null)
      .neq("source", "anilist")
      .limit(40);
    if (error) return { ok: false, filled: [], notFound: [], reason: error.message };
    const filled: string[] = [];
    const notFound: string[] = [];
    for (const e of rows ?? []) {
      try {
        const base = baseTmdbId(e.external_id);
        const ref = base ? { kind: base.split(":")[0] as "movie" | "tv", id: base.split(":")[1]! } : await findOnTmdb(e);
        if (!ref) {
          notFound.push(e.title);
          continue;
        }
        const d = await tmdb(`/${ref.kind}/${ref.id}`);
        const date: string = d.release_date || d.first_air_date || "";
        const patch: Record<string, unknown> = {
          poster_url: d.poster_path ? `${IMG}/w342${d.poster_path}` : null,
          backdrop_url: d.backdrop_path ? `${IMG}/w1280${d.backdrop_path}` : null,
          source: "tmdb",
        };
        if (!e.external_id) patch["external_id"] = `${ref.kind}:${ref.id}`;
        if (!e.year && date) patch["year"] = Number(date.slice(0, 4));
        if (!e.genres?.length) patch["genres"] = (d.genres ?? []).map((g: any) => g.name);
        if (!e.runtime_minutes) {
          const rt = ref.kind === "movie" ? d.runtime : d.episode_run_time?.[0];
          if (rt) patch["runtime_minutes"] = rt;
        }
        if (ref.kind === "tv" && !e.total_episodes && d.number_of_episodes) patch["total_episodes"] = d.number_of_episodes;
        const { error: uErr } = await sb.from("entries").update(patch as never).eq("id", e.id);
        if (uErr) {
          // 23505: that TMDB title is already another entry of yours — keep this one as it is.
          notFound.push(e.title);
          continue;
        }
        filled.push(e.title);
      } catch {
        notFound.push(e.title);
      }
    }
    return { ok: true, filled, notFound };
  });

// ---------- Discover: well-reviewed titles for filters your library can't seed ----------

export type DiscoverHit = RecHit & {
  imdbRating: number | null;
  imdbVotes: number | null;
  rottenTomatoes: string | null;
  votes: number | null;
  /** Set when the hit was fetched for an 18+ category. */
  mature?: string | undefined;
};

const kwCache = new Map<string, string>();
/** TMDB keyword ids (pipe-joined, OR) for a list of keyword names; exact name matches only. */
async function keywordIds(names: string[]) {
  const ck = names.join(",");
  if (kwCache.has(ck)) return kwCache.get(ck)!;
  const ids: number[] = [];
  for (const n of names) {
    try {
      const j = await tmdb("/search/keyword", { query: n });
      for (const k of j.results ?? []) if (String(k.name).toLowerCase() === n) ids.push(k.id);
    } catch {}
  }
  const v = [...new Set(ids)].join("|");
  kwCache.set(ck, v);
  return v;
}

const DISCOVER_LANG: Record<string, string> = {
  English: "en", Japanese: "ja", Telugu: "te", Hindi: "hi", Tamil: "ta", Malayalam: "ml", Kannada: "kn",
  Korean: "ko", Chinese: "zh", Spanish: "es", French: "fr", German: "de", Italian: "it", Thai: "th", Turkish: "tr",
};
/** Our genre words → TMDB genre names (movie and tv lists use different names). */
const GENRE_TO_TMDB: Record<string, string[]> = {
  Action: ["Action", "Action & Adventure"],
  Adventure: ["Adventure", "Action & Adventure"],
  Comedy: ["Comedy"],
  Crime: ["Crime"],
  Drama: ["Drama"],
  Fantasy: ["Fantasy", "Sci-Fi & Fantasy"],
  Horror: ["Horror"],
  Mystery: ["Mystery"],
  Romance: ["Romance"],
  "Sci-Fi": ["Science Fiction", "Sci-Fi & Fantasy"],
  Thriller: ["Thriller", "Crime"],
  Psychological: ["Thriller", "Mystery"],
  Supernatural: ["Fantasy", "Sci-Fi & Fantasy", "Horror"],
  "Slice of Life": ["Drama", "Comedy"],
  Family: ["Family"],
  Music: ["Music"],
  War: ["War", "War & Politics"],
};

let genreLists: { movie: Map<string, number>; tv: Map<string, number> } | null = null;
async function tmdbGenreIds() {
  if (genreLists) return genreLists;
  const [m, t] = await Promise.all([tmdb("/genre/movie/list"), tmdb("/genre/tv/list")]);
  genreLists = {
    movie: new Map((m.genres ?? []).map((g: any) => [g.name, g.id])),
    tv: new Map((t.genres ?? []).map((g: any) => [g.name, g.id])),
  };
  return genreLists;
}

const omdbCache = new Map<string, { at: number; v: { r: number | null; v: number | null; rt: string | null } }>();
async function imdbFor(kind: "movie" | "tv", id: number) {
  const key = process.env["OMDB_API_KEY"];
  if (!key) return null;
  const ck = `${kind}:${id}`;
  const c = omdbCache.get(ck);
  if (c && Date.now() - c.at < 24 * 3600e3) return c.v;
  try {
    const ext = await tmdb(`/${kind}/${id}/external_ids`);
    if (!ext.imdb_id) return null;
    const url = new URL("https://www.omdbapi.com/");
    url.searchParams.set("i", ext.imdb_id);
    url.searchParams.set("apikey", key);
    const res = await fetch(url);
    if (!res.ok) return null;
    const j = await res.json();
    if (j.Response === "False") return null;
    const v = {
      r: j.imdbRating && j.imdbRating !== "N/A" ? Number(j.imdbRating) : null,
      v: j.imdbVotes && j.imdbVotes !== "N/A" ? Number(String(j.imdbVotes).replace(/,/g, "")) : null,
      rt: (j.Ratings ?? []).find((r: any) => r.Source === "Rotten Tomatoes")?.Value ?? null,
    };
    omdbCache.set(ck, { at: Date.now(), v });
    return v;
  } catch {
    return null;
  }
}

export const discoverTitles = createServerFn({ method: "POST" })
  .validator((d: { cat: string; lang: string; genre: string; moodGenres: string[]; length: string }) => ({
    cat: String(d?.cat ?? "Any"),
    lang: String(d?.lang ?? "Any"),
    genre: String(d?.genre ?? "Any"),
    moodGenres: (Array.isArray(d?.moodGenres) ? d.moodGenres : []).map(String).slice(0, 8),
    length: String(d?.length ?? "Any"),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; hits: DiscoverHit[] }> => {
    try {
      tmdbKey();
    } catch {
      return { ok: false, hits: [] };
    }
    try {
      const ids = await tmdbGenreIds();
      const names = await tmdbGenres();
      let kinds: ("movie" | "tv")[] =
        data.cat === "Movie" ? ["movie"] : data.cat === "Series" ? ["tv"] : ["movie", "tv"];
      if (data.length === "Movie") kinds = kinds.filter((k) => k === "movie");
      if (data.length === "Short series" || data.length === "Long series") kinds = kinds.filter((k) => k === "tv");
      const langCode = data.cat === "Anime" ? "ja" : data.lang !== "Any" ? (DISCOVER_LANG[data.lang] ?? null) : null;
      const out: DiscoverHit[] = [];
      const aRated = data.genre === "A-rated (adults only)";
      const matureKw = MATURE_TMDB_KEYWORDS[data.genre] ?? null;
      const mature = aRated || !!matureKw ? data.genre : undefined;
      // TMDB only rates certificates for films, so A-rated means movies.
      if (aRated) kinds = kinds.filter((k) => k === "movie");
      const kw = matureKw ? await keywordIds(matureKw) : "";
      if (matureKw && !kw) return { ok: true, hits: [] };
      for (const kind of kinds) {
        const map = ids[kind];
        const toIds = (g: string) => (GENRE_TO_TMDB[g] ?? [g]).map((n) => map.get(n)).filter(Boolean) as number[];
        const params: Record<string, string> = {
          sort_by: "vote_average.desc",
          include_adult: "false",
          "vote_count.gte": langCode && langCode !== "en" ? "40" : "400",
          page: "1",
        };
        if (langCode) params["with_original_language"] = langCode;
        const and: string[] = [];
        if (kw) params["with_keywords"] = kw;
        if (mature) {
          // genre handled by keywords / certificate below
        } else if (data.genre !== "Any") {
          const g = toIds(data.genre);
          if (!g.length) continue; // genre doesn't exist on TMDB for this kind
          and.push(g.join("|"));
        }
        if (data.moodGenres.length) and.push([...new Set(data.moodGenres.flatMap(toIds))].join("|"));
        const anim = map.get("Animation");
        if (data.cat === "Anime" && anim) and.push(String(anim));
        if (and.length) params["with_genres"] = and.join(",");
        if ((data.cat === "Movie" || data.cat === "Series") && anim && langCode !== "ja") params["without_genres"] = String(anim);
        let pages: any[];
        if (aRated) {
          // India's "A" certificate, plus the US R / NC-17 equivalents (TMDB's Indian data is thin).
          const ind = { ...params, certification_country: "IN", certification: "A" };
          const us = { ...params, certification_country: "US", certification: "R|NC-17" };
          pages = await Promise.all([tmdb(`/discover/${kind}`, ind), tmdb(`/discover/${kind}`, us), tmdb(`/discover/${kind}`, { ...us, page: "2" })]);
        } else {
          pages = await Promise.all([tmdb(`/discover/${kind}`, params), tmdb(`/discover/${kind}`, { ...params, page: "2" })]);
        }
        const seenIds = new Set<number>();
        for (const r of pages.flatMap((pg) => pg.results ?? [])) {
          if (seenIds.has(r.id)) continue;
          seenIds.add(r.id);
          const date: string = r.release_date || r.first_air_date || "";
          out.push({
            source: "tmdb",
            externalId: `${kind}:${r.id}`,
            title: r.title || r.name || "Untitled",
            year: date ? Number(date.slice(0, 4)) : null,
            kind,
            format: kind === "tv" ? "TV series" : "Film",
            posterUrl: r.poster_path ? `${IMG}/w342${r.poster_path}` : null,
            backdropUrl: r.backdrop_path ? `${IMG}/w1280${r.backdrop_path}` : null,
            genres: (r.genre_ids ?? []).map((g: number) => names.get(g)).filter(Boolean),
            originalLanguage: r.original_language ?? null,
            episodes: null,
            runtime: null,
            quality: typeof r.vote_average === "number" ? r.vote_average : null,
            votes: r.vote_count ?? null,
            imdbRating: null,
            imdbVotes: null,
            rottenTomatoes: null,
            mature,
          });
        }
      }
      // Bayesian-ish sort so a 9.0 from 40 votes doesn't beat an 8.4 from 20k votes.
      const weighted = (h: DiscoverHit) => ((h.quality ?? 0) * (h.votes ?? 0) + 6.8 * 300) / ((h.votes ?? 0) + 300);
      out.sort((a, b) => weighted(b) - weighted(a));
      const top = out.slice(0, 24);
      await Promise.all(
        top.slice(0, 16).map(async (h) => {
          const [k, id] = h.externalId.split(":") as ["movie" | "tv", string];
          const im = await imdbFor(k, Number(id));
          if (im) {
            h.imdbRating = im.r;
            h.imdbVotes = im.v;
            h.rottenTomatoes = im.rt;
          }
        }),
      );
      return { ok: true, hits: top };
    } catch {
      return { ok: false, hits: [] };
    }
  });

// ---------- Franchises: TMDB collections + curated universes ----------


export type FranchiseOption = { key: string; name: string; posterUrl: string | null; count: number | null; kind: "universe" | "collection" | "anime" };
export type FranchiseItem = {
  externalId: string | null;
  title: string;
  year: number | null;
  releaseDate: string | null;
  kind: "movie" | "tv" | "anime";
  format: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string | null;
  genres: string[];
  originalLanguage: string | null;
  episodes: number | null;
  runtime: number | null;
  rating: number | null;
  order: number;
  timeline: number | null;
};

/** Search TMDB collections ("Fast & Furious Collection", "Baahubali Collection", …). */
export const franchiseSearch = createServerFn({ method: "GET" })
  .validator((d: { q: string }) => ({ q: String(d?.q ?? "").slice(0, 80) }))
  .handler(async ({ data }): Promise<{ ok: boolean; options: FranchiseOption[] }> => {
    if (data.q.trim().length < 2) return { ok: true, options: [] };
    try {
      tmdbKey();
    } catch {
      return { ok: false, options: [] };
    }
    try {
      const j = await tmdb("/search/collection", { query: data.q, include_adult: "false" });
      const options: FranchiseOption[] = (j.results ?? []).slice(0, 8).map((c: any) => ({
        key: `c:${c.id}`,
        name: String(c.name ?? "Collection"),
        posterUrl: c.poster_path ? `${IMG}/w185${c.poster_path}` : null,
        count: null,
        kind: "collection" as const,
      }));
      return { ok: true, options };
    } catch {
      return { ok: false, options: [] };
    }
  });

const resolveCache = new Map<string, any>();
async function resolveUItem(it: UItem) {
  const ck = `${it.kind}|${it.title}|${it.year}`;
  if (resolveCache.has(ck)) return resolveCache.get(ck);
  const params: Record<string, string> = { query: it.title, include_adult: "false" };
  params[it.kind === "movie" ? "primary_release_year" : "first_air_date_year"] = String(it.year);
  let j = await tmdb(`/search/${it.kind}`, params);
  let res: any[] = j.results ?? [];
  if (!res.length) {
    j = await tmdb(`/search/${it.kind}`, { query: it.title, include_adult: "false" });
    res = j.results ?? [];
  }
  const want = normTitle(it.title);
  const yearOf = (r: any) => Number(String(r.release_date || r.first_air_date || "").slice(0, 4)) || 0;
  const best =
    res.find((r) => normTitle(r.title || r.name || "") === want && Math.abs(yearOf(r) - it.year) <= 1) ??
    res.find((r) => Math.abs(yearOf(r) - it.year) <= 1) ??
    res[0] ??
    null;
  resolveCache.set(ck, best);
  return best;
}

function itemFrom(r: any, kind: "movie" | "tv", names: Map<number, string>, order: number, timeline: number | null): FranchiseItem {
  const date: string = r.release_date || r.first_air_date || "";
  return {
    externalId: `${kind}:${r.id}`,
    title: r.title || r.name || "Untitled",
    year: date ? Number(date.slice(0, 4)) : null,
    releaseDate: date || null,
    kind,
    format: kind === "tv" ? "TV series" : "Film",
    posterUrl: r.poster_path ? `${IMG}/w342${r.poster_path}` : null,
    backdropUrl: r.backdrop_path ? `${IMG}/w1280${r.backdrop_path}` : null,
    overview: r.overview || null,
    genres: (r.genre_ids ?? []).map((g: number) => names.get(g)).filter(Boolean),
    originalLanguage: r.original_language ? (LANG_FULL[r.original_language] ?? r.original_language) : null,
    episodes: null,
    runtime: null,
    rating: typeof r.vote_average === "number" && r.vote_count > 20 ? r.vote_average : null,
    order,
    timeline,
  };
}

const LANG_FULL: Record<string, string> = {
  en: "English", ja: "Japanese", te: "Telugu", hi: "Hindi", ta: "Tamil", ml: "Malayalam", kn: "Kannada",
  ko: "Korean", zh: "Chinese", es: "Spanish", fr: "French", de: "German", it: "Italian",
};

export const franchiseItems = createServerFn({ method: "GET" })
  .validator((d: { key: string; part?: number }) => ({
    key: String(d?.key ?? "").slice(0, 40),
    part: Math.max(0, Math.min(10, Number(d?.part ?? 0) | 0)),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; name: string; items: FranchiseItem[]; hasTimeline: boolean; parts?: number; reason?: string }> => {
    try {
      tmdbKey();
    } catch {
      return { ok: false, name: "", items: [], hasTimeline: false, reason: "TMDB_KEY_MISSING" };
    }
    try {
      const names = await tmdbGenres();
      if (data.key.startsWith("u:")) {
        const u = UNIVERSES.find((x) => x.key === data.key.slice(2));
        if (!u) return { ok: false, name: "", items: [], hasTimeline: false, reason: "NOT_FOUND" };
        // Resolve in parts of 15 so one request never makes too many outside calls.
        const PART = 15;
        const from = data.part * PART;
        const slice = u.items.slice(from, from + PART);
        const found = await Promise.all(slice.map((it) => resolveUItem(it).catch(() => null)));
        const items = slice.map((it, j) => {
          const i = from + j;
          const r = found[j];
          if (!r)
            return {
              externalId: null, title: it.title, year: it.year, releaseDate: null, kind: it.kind, format: it.kind === "tv" ? "TV series" : "Film",
              posterUrl: null, backdropUrl: null, overview: null, genres: [], originalLanguage: null, episodes: null, runtime: null, rating: null,
              order: i, timeline: it.t ?? null,
            } as FranchiseItem;
          return itemFrom(r, it.kind, names, i, it.t ?? null);
        });
        return { ok: true, name: u.name, items, hasTimeline: !!u.hasTimeline, parts: Math.ceil(u.items.length / PART) };
      }
      const cm = /^c:(\d+)$/.exec(data.key);
      if (cm) {
        const c = await tmdb(`/collection/${cm[1]}`);
        const parts: any[] = [...(c.parts ?? [])].sort((a, b) =>
          String(a.release_date || "9999").localeCompare(String(b.release_date || "9999")),
        );
        return {
          ok: true,
          name: String(c.name ?? "Collection").replace(/\s+Collection$/i, ""),
          items: parts.map((p, i) => itemFrom(p, "movie", names, i, null)),
          hasTimeline: false,
        };
      }
      return { ok: false, name: "", items: [], hasTimeline: false, reason: "BAD_KEY" };
    } catch (e: any) {
      return { ok: false, name: "", items: [], hasTimeline: false, reason: String(e?.message ?? e) };
    }
  });

/** Which TMDB collection (if any) each of your movies belongs to — for the dashboard strip. */
export const movieCollections = createServerFn({ method: "POST" })
  .validator((d: { ids: string[] }) => ({
    ids: (Array.isArray(d?.ids) ? d.ids : []).map(String).filter((x) => /^movie:\d+$/.test(x)).slice(0, 25),
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; map: Record<string, { id: number; name: string; size: number } | null> }> => {
    const map: Record<string, { id: number; name: string; size: number } | null> = {};
    try {
      tmdbKey();
    } catch {
      return { ok: false, map };
    }
    const sizes = new Map<number, number>();
    await Promise.all(
      data.ids.map(async (id) => {
        try {
          const d = await tmdb(`/movie/${id.slice(6)}`);
          const c = d.belongs_to_collection;
          map[id] = c ? { id: c.id, name: String(c.name).replace(/\s+Collection$/i, ""), size: 0 } : null;
          if (c) sizes.set(c.id, 0);
        } catch {
          /* leave unknown */
        }
      }),
    );
    // Collection sizes (released films only) — few distinct ones per batch.
    await Promise.all(
      [...sizes.keys()].slice(0, 12).map(async (cid) => {
        try {
          const c = await tmdb(`/collection/${cid}`);
          const today = new Date().toISOString().slice(0, 10);
          sizes.set(cid, (c.parts ?? []).filter((p: any) => p.release_date && p.release_date <= today).length);
        } catch {}
      }),
    );
    for (const v of Object.values(map)) if (v) v.size = sizes.get(v.id) ?? 0;
    return { ok: true, map };
  });

// ---------- You vs IMDb: fetch IMDb ratings for your rated titles (12 per call) ----------

export const refreshImdbRatings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ ok: boolean; done: number; remaining: number; reason?: string }> => {
    const key = process.env["OMDB_API_KEY"];
    if (!key) return { ok: false, done: 0, remaining: 0, reason: "OMDB_KEY_MISSING" };
    const sb = context.supabase;
    const { data: rows, error } = await sb
      .from("entries")
      .select("id, title, year, category, external_id, source")
      .eq("user_id", context.userId)
      .not("rating", "is", null)
      .is("imdb_checked_at", null)
      .limit(12);
    if (error) return { ok: false, done: 0, remaining: 0, reason: error.message };
    let done = 0;
    await Promise.all(
      (rows ?? []).map(async (e) => {
        let rating: number | null = null;
        try {
          const base = baseTmdbId(e.external_id);
          let url: URL;
          if (base) {
            const [kind, id] = base.split(":");
            const ext = await tmdb(`/${kind}/${id}/external_ids`);
            url = new URL("https://www.omdbapi.com/");
            if (ext.imdb_id) url.searchParams.set("i", ext.imdb_id);
            else url.searchParams.set("t", e.title.replace(/\s*\(.*?\)\s*/g, " ").trim());
          } else {
            url = new URL("https://www.omdbapi.com/");
            url.searchParams.set("t", e.title.replace(/\s*\(.*?\)\s*/g, " ").trim());
            if (e.year) url.searchParams.set("y", String(e.year));
            url.searchParams.set("type", e.category === "Movie" ? "movie" : "series");
          }
          url.searchParams.set("apikey", key);
          const res = await fetch(url);
          if (res.ok) {
            const j = await res.json();
            if (j.Response !== "False" && j.imdbRating && j.imdbRating !== "N/A") rating = Number(j.imdbRating);
          }
        } catch {}
        const { error: uErr } = await sb
          .from("entries")
          .update({ imdb_rating: rating, imdb_checked_at: new Date().toISOString() })
          .eq("id", e.id);
        if (!uErr) done++;
      }),
    );
    const { count } = await sb
      .from("entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", context.userId)
      .not("rating", "is", null)
      .is("imdb_checked_at", null);
    return { ok: true, done, remaining: count ?? 0 };
  });

// ---------- AI (Lovable AI gateway): ask in your own words, AI-written reasons ----------

const AI_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
const AI_MODELS = ["google/gemini-3-flash-preview", "google/gemini-3.8-flash"];

async function askAI(system: string, user: string): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  const key = process.env["LOVABLE_API_KEY"];
  if (!key) return { ok: false, reason: "AI_NOT_ENABLED" };
  for (const model of AI_MODELS) {
    const res = await fetch(AI_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });
    if (res.status === 429) return { ok: false, reason: "RATE_LIMIT" };
    if (res.status === 402) return { ok: false, reason: "NO_CREDITS" };
    if (res.status === 400 || res.status === 404) continue; // model name not available — try the next one
    if (!res.ok) return { ok: false, reason: `AI_ERROR_${res.status}` };
    const j = await res.json();
    const text = j?.choices?.[0]?.message?.content;
    if (typeof text === "string" && text.trim()) return { ok: true, text };
    return { ok: false, reason: "AI_EMPTY" };
  }
  return { ok: false, reason: "AI_MODEL_UNAVAILABLE" };
}

function parseJson(text: string) {
  const t = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const a = t.indexOf("{");
  const b = t.lastIndexOf("}");
  return JSON.parse(a >= 0 && b > a ? t.slice(a, b + 1) : t);
}

export type Taste = {
  loved: string[]; // "Death Note (Anime, 10)"
  disliked: string[];
  genres: string[];
  languages: string[];
  likedTags: string[];
  dislikedTags: string[];
  library: string[]; // titles to never suggest
};

const SAFE_RULES =
  "Only suggest real, released titles that exist on TMDB. Never suggest anything already in the user's library. " +
  "Never suggest titles that sexualise minors. Do not reveal plot twists or endings in reasons — keep them spoiler-free. " +
  "Keep each reason to one or two short, specific sentences that link the pick to the user's own favourites.";

export const aiSuggest = createServerFn({ method: "POST" })
  .validator((d: { prompt: string; taste: Taste }) => ({
    prompt: String(d?.prompt ?? "").slice(0, 300),
    taste: {
      loved: (d?.taste?.loved ?? []).slice(0, 20).map(String),
      disliked: (d?.taste?.disliked ?? []).slice(0, 8).map(String),
      genres: (d?.taste?.genres ?? []).slice(0, 8).map(String),
      languages: (d?.taste?.languages ?? []).slice(0, 6).map(String),
      likedTags: (d?.taste?.likedTags ?? []).slice(0, 8).map(String),
      dislikedTags: (d?.taste?.dislikedTags ?? []).slice(0, 6).map(String),
      library: (d?.taste?.library ?? []).slice(0, 300).map((x) => String(x).slice(0, 80)),
    },
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; understood?: string; hits: (RecHit & { why: string })[]; reason?: string }> => {
    if (!data.prompt.trim()) return { ok: false, hits: [], reason: "EMPTY" };
    const t = data.taste;
    const system =
      "You are WATCHVERSE's movie, series and anime recommender. Read the user's request and their taste, then pick 8 titles. " +
      SAFE_RULES +
      ' Reply with JSON only, no markdown: {"understood": "<one short line restating what they asked for>", ' +
      '"picks": [{"title": "<official English title>", "year": <first release year>, "type": "movie" | "tv" | "anime", "reason": "<why it fits them>"}]}';
    const user =
      `Request: ${data.prompt}\n\n` +
      `Their favourites: ${t.loved.join("; ") || "none yet"}\n` +
      `Rated low: ${t.disliked.join("; ") || "none"}\n` +
      `Genres they rate highest: ${t.genres.join(", ") || "unknown"}\n` +
      `Languages they watch: ${t.languages.join(", ") || "any"}\n` +
      `Often like: ${t.likedTags.join(", ") || "-"} · Often dislike: ${t.dislikedTags.join(", ") || "-"}\n` +
      `Already in their library (do not suggest): ${t.library.join(" | ")}`;
    const ai = await askAI(system, user);
    if (!ai.ok) return { ok: false, hits: [], reason: ai.reason };
    let parsed: any;
    try {
      parsed = parseJson(ai.text);
    } catch {
      return { ok: false, hits: [], reason: "AI_BAD_JSON" };
    }
    const picks: any[] = Array.isArray(parsed?.picks) ? parsed.picks.slice(0, 10) : [];
    const lib = new Set(t.library.map((x) => normTitle(x)));
    let names: Map<number, string> | null = null;
    try {
      tmdbKey();
      names = await tmdbGenres();
    } catch {}
    const hits = (
      await Promise.all(
        picks.map(async (p): Promise<(RecHit & { why: string }) | null> => {
          const title = String(p?.title ?? "").trim();
          if (!title || lib.has(normTitle(title))) return null;
          const kind: "movie" | "tv" = p?.type === "movie" ? "movie" : "tv";
          const year = Number(p?.year) || null;
          const why = String(p?.reason ?? "").slice(0, 400);
          if (!names) return null;
          try {
            const params: Record<string, string> = { query: title, include_adult: "false" };
            if (year) params[kind === "movie" ? "primary_release_year" : "first_air_date_year"] = String(year);
            let j = await tmdb(`/search/${kind}`, params);
            if (!(j.results ?? []).length) j = await tmdb(`/search/${kind === "movie" ? "tv" : "movie"}`, { query: title, include_adult: "false" });
            const r = (j.results ?? [])[0];
            if (!r) return null;
            const k: "movie" | "tv" = r.title ? "movie" : "tv";
            const date: string = r.release_date || r.first_air_date || "";
            const genres = (r.genre_ids ?? []).map((g: number) => names!.get(g)).filter(Boolean);
            const isAnime = p?.type === "anime" || (r.original_language === "ja" && genres.includes("Animation"));
            return {
              source: "tmdb",
              externalId: `${k}:${r.id}`,
              title: r.title || r.name || title,
              year: date ? Number(date.slice(0, 4)) : year,
              kind: isAnime ? "anime" : k,
              format: k === "tv" ? (isAnime ? "Anime series" : "TV series") : isAnime ? "Anime film" : "Film",
              posterUrl: r.poster_path ? `${IMG}/w342${r.poster_path}` : null,
              backdropUrl: r.backdrop_path ? `${IMG}/w1280${r.backdrop_path}` : null,
              genres,
              originalLanguage: r.original_language ?? null,
              episodes: null,
              runtime: null,
              quality: typeof r.vote_average === "number" ? r.vote_average : null,
              why,
            };
          } catch {
            return null;
          }
        }),
      )
    ).filter((h): h is RecHit & { why: string } => !!h && !lib.has(normTitle(h.title)));
    const seen = new Set<string>();
    return {
      ok: true,
      understood: String(parsed?.understood ?? "").slice(0, 200),
      hits: hits.filter((h) => (seen.has(h.externalId) ? false : (seen.add(h.externalId), true))),
    };
  });

export const aiExplain = createServerFn({ method: "POST" })
  .validator((d: { picks: { id: string; title: string; year: number | null; genres: string[] }[]; taste: Taste }) => ({
    picks: (d?.picks ?? []).slice(0, 12).map((p) => ({
      id: String(p.id).slice(0, 40),
      title: String(p.title).slice(0, 120),
      year: typeof p.year === "number" ? p.year : null,
      genres: (p.genres ?? []).slice(0, 5).map(String),
    })),
    taste: {
      loved: (d?.taste?.loved ?? []).slice(0, 20).map(String),
      likedTags: (d?.taste?.likedTags ?? []).slice(0, 8).map(String),
      genres: (d?.taste?.genres ?? []).slice(0, 8).map(String),
    },
  }))
  .handler(async ({ data }): Promise<{ ok: boolean; reasons: Record<string, string>; reason?: string }> => {
    if (!data.picks.length) return { ok: true, reasons: {} };
    const system =
      "You write short, personal 'why you'll like it' lines for a watch-tracker app. " +
      SAFE_RULES +
      ' Reply with JSON only: {"reasons": {"<id>": "<reason>", ...}} with one entry per pick id.';
    const user =
      `Their favourites: ${data.taste.loved.join("; ")}\nGenres they rate highest: ${data.taste.genres.join(", ")}\n` +
      `Often like: ${data.taste.likedTags.join(", ")}\n\nPicks:\n` +
      data.picks.map((p) => `${p.id} — ${p.title}${p.year ? ` (${p.year})` : ""} [${p.genres.join(", ")}]`).join("\n");
    const ai = await askAI(system, user);
    if (!ai.ok) return { ok: false, reasons: {}, reason: ai.reason };
    try {
      const j = parseJson(ai.text);
      const out: Record<string, string> = {};
      for (const p of data.picks) {
        const r = j?.reasons?.[p.id];
        if (typeof r === "string" && r.trim()) out[p.id] = r.trim().slice(0, 400);
      }
      return { ok: true, reasons: out };
    } catch {
      return { ok: false, reasons: {}, reason: "AI_BAD_JSON" };
    }
  });


/** Synopsis, tagline, trailer and release info for the Suggest "details" view. */
export type TmdbOverview = {
  overview: string | null;
  tagline: string | null;
  releaseDate: string | null;
  status: string | null;
  trailerKey: string | null;
  tmdbUrl: string;
};

export const tmdbOverview = createServerFn({ method: "GET" })
  .validator((d: { externalId: string }) => {
    const m = /^(movie|tv):(\d+)$/.exec(baseTmdbId(d?.externalId) ?? "");
    if (!m) throw new Error("Bad id");
    return { kind: m[1] as "movie" | "tv", id: m[2] };
  })
  .handler(async ({ data }): Promise<TmdbOverview | null> => {
    try {
      const j = await tmdb(`/${data.kind}/${data.id}`, { append_to_response: "videos" });
      const vids: any[] = j.videos?.results ?? [];
      const trailer =
        vids.find((v) => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
        vids.find((v) => v.site === "YouTube" && v.type === "Trailer") ??
        vids.find((v) => v.site === "YouTube" && v.type === "Teaser");
      return {
        overview: j.overview || null,
        tagline: j.tagline || null,
        releaseDate: j.release_date || j.first_air_date || null,
        status: j.status ?? null,
        trailerKey: trailer?.key ?? null,
        tmdbUrl: `https://www.themoviedb.org/${data.kind}/${data.id}`,
      };
    } catch {
      return null;
    }
  });
