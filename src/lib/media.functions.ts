import { createServerFn } from "@tanstack/react-start";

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
    const m = /^(movie|tv):(\d+)$/.exec(String(d?.externalId ?? ""));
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
    tmdbExternalId:
      d?.tmdbExternalId && /^(movie|tv):\d+$/.test(d.tmdbExternalId) ? d.tmdbExternalId : null,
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
    ids: (Array.isArray(d?.ids) ? d.ids : []).filter((x) => /^(movie|tv):\d+$/.test(String(x))).slice(0, 14),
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
  const m = /^(movie|tv):(\d+)$/.exec(it.externalId);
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
