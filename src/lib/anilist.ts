/* AniList GraphQL search (public, no key, CORS-enabled — called from the browser). */

export type AniHit = {
  source: "anilist";
  externalId: string; // "anilist:12345"
  title: string;
  year: number | null;
  kind: "anime";
  format: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  episodes: number | null;
  duration: number | null;
  genres: string[];
  originalLanguage: string | null;
  characters: { name: string; image_url: string | null; source_id: string }[];
};

const QUERY = `
query ($search: String) {
  Page(perPage: 6) {
    media(search: $search, type: ANIME, sort: SEARCH_MATCH) {
      id
      title { romaji english }
      seasonYear
      startDate { year }
      format
      episodes
      duration
      genres
      countryOfOrigin
      coverImage { large }
      bannerImage
      characters(role: MAIN, perPage: 10) { nodes { id name { full } image { large } } }
    }
  }
}`;

const FORMAT: Record<string, string> = {
  TV: "Anime series",
  TV_SHORT: "Anime series",
  MOVIE: "Anime film",
  OVA: "OVA",
  ONA: "Anime series",
  SPECIAL: "Anime special",
};

const COUNTRY_LANG: Record<string, string> = { JP: "Japanese", CN: "Chinese", KR: "Korean", TW: "Chinese" };

export async function searchAniList(q: string, signal?: AbortSignal): Promise<AniHit[]> {
  if (q.trim().length < 2) return [];
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: QUERY, variables: { search: q } }),
    signal: signal ?? null,
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = await res.json();
  const media: any[] = json?.data?.Page?.media ?? [];
  return media.map((m) => ({
    source: "anilist" as const,
    externalId: `anilist:${m.id}`,
    title: m.title?.english || m.title?.romaji || "Untitled",
    year: m.seasonYear ?? m.startDate?.year ?? null,
    kind: "anime" as const,
    format: FORMAT[m.format] ?? m.format ?? null,
    posterUrl: m.coverImage?.large ?? null,
    backdropUrl: m.bannerImage ?? null,
    episodes: m.episodes ?? null,
    duration: m.duration ?? null,
    genres: m.genres ?? [],
    originalLanguage: COUNTRY_LANG[m.countryOfOrigin] ?? null,
    characters: (m.characters?.nodes ?? []).map((c: any) => ({
      name: c.name?.full ?? "Unknown",
      image_url: c.image?.large ?? null,
      source_id: `anilist-char:${c.id}`,
    })),
  }));
}

/** ISO 639-1 → display name for the languages we care about most. */
export const LANG_NAMES: Record<string, string> = {
  en: "English",
  ja: "Japanese",
  te: "Telugu",
  hi: "Hindi",
  ta: "Tamil",
  ml: "Malayalam",
  kn: "Kannada",
  ko: "Korean",
  zh: "Chinese",
  cn: "Chinese",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  ru: "Russian",
  th: "Thai",
  tr: "Turkish",
};
export function langName(code: string | null | undefined) {
  if (!code) return null;
  return LANG_NAMES[code] ?? code.toUpperCase();
}


const CHAR_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    characters(sort: [ROLE, RELEVANCE], perPage: 16) { nodes { id name { full } image { large } } }
  }
}`;

/** Main + supporting characters for one AniList anime (by numeric id). */
export async function aniListCharacters(id: number) {
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: CHAR_QUERY, variables: { id } }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = await res.json();
  const nodes: any[] = json?.data?.Media?.characters?.nodes ?? [];
  return nodes.map((c) => ({
    name: c.name?.full ?? "Unknown",
    image_url: c.image?.large ?? null,
    source_id: `anilist-char:${c.id}`,
  }));
}

/** AniList community recommendations for several anime seeds in one GraphQL call. */
export async function aniListRecommendations(ids: number[]) {
  const seeds = ids.filter((n) => Number.isFinite(n)).slice(0, 12);
  if (!seeds.length) return {} as Record<string, any[]>;
  const body = seeds
    .map(
      (id, i) => `s${i}: Media(id: ${id}, type: ANIME) {
        recommendations(sort: RATING_DESC, perPage: 12) { nodes { rating mediaRecommendation {
          id title { romaji english } format episodes duration genres seasonYear averageScore countryOfOrigin
          coverImage { large } bannerImage
        } } }
      }`,
    )
    .join("\n");
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: `query {\n${body}\n}` }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = await res.json();
  const out: Record<string, any[]> = {};
  seeds.forEach((id, i) => {
    const nodes: any[] = json?.data?.[`s${i}`]?.recommendations?.nodes ?? [];
    out[`anilist:${id}`] = nodes
      .filter((n) => n?.mediaRecommendation && (n.rating ?? 0) > 0)
      .map((n) => {
        const m = n.mediaRecommendation;
        return {
          source: "anilist",
          externalId: `anilist:${m.id}`,
          title: m.title?.english || m.title?.romaji || "Untitled",
          year: m.seasonYear ?? null,
          kind: "anime",
          format: FORMAT[m.format] ?? m.format ?? null,
          posterUrl: m.coverImage?.large ?? null,
          backdropUrl: m.bannerImage ?? null,
          genres: m.genres ?? [],
          originalLanguage: COUNTRY_LANG[m.countryOfOrigin] ?? "Japanese",
          episodes: m.episodes ?? null,
          runtime: m.duration ?? null,
          quality: typeof m.averageScore === "number" ? m.averageScore / 10 : null,
        };
      });
  });
  return out;
}

/* ---------- Discover: top-rated anime for a genre / mood / length (no seeds needed) ---------- */

/** Adult titles with these tags are never shown. Content sexualising minors is excluded outright. */
const MINOR_TAGS = ["loli", "lolicon", "shota", "shotacon", "primarily child cast", "primarily teen cast", "school", "kids", "elementary school", "middle school", "high school", "school club"];
const MINOR_TAGS_SOFT = ["loli", "lolicon", "shota", "shotacon", "primarily child cast"];

export const ANILIST_ONLY_GENRES = ["Ecchi", "Hentai", "Mecha", "Mahou Shoujo"];

export async function discoverAniList(opts: { genre: string; moodGenres: string[]; length: string }) {
  const adult = opts.genre === "Hentai";
  const anilistGenres = new Set([
    "Action", "Adventure", "Comedy", "Drama", "Ecchi", "Fantasy", "Hentai", "Horror", "Mahou Shoujo", "Mecha",
    "Music", "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller",
  ]);
  const vars: Record<string, unknown> = {
    adult,
    pop: adult ? 400 : 4000,
  };
  if (opts.genre !== "Any") {
    if (!anilistGenres.has(opts.genre)) return [];
    if (!adult) vars["genre"] = opts.genre;
  }
  const mood = opts.moodGenres.filter((g) => anilistGenres.has(g));
  if (mood.length) vars["genreIn"] = mood;
  if (opts.length === "Movie") vars["fmt"] = ["MOVIE"];
  if (opts.length === "Short series") vars["epsLt"] = 14;
  if (opts.length === "Long series") vars["epsGt"] = 24;
  const query = `query($adult:Boolean,$genre:String,$genreIn:[String],$fmt:[MediaFormat],$epsLt:Int,$epsGt:Int,$pop:Int){
    Page(perPage: 50){ media(type: ANIME, isAdult: $adult, genre: $genre, genre_in: $genreIn, format_in: $fmt,
      episodes_lesser: $epsLt, episodes_greater: $epsGt, popularity_greater: $pop,
      sort: [SCORE_DESC, POPULARITY_DESC]) {
      id isAdult title { romaji english } format episodes duration genres seasonYear averageScore popularity countryOfOrigin
      coverImage { large } bannerImage tags { name }
    } } }`;
  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query, variables: vars }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}`);
  const json = await res.json();
  const block = new Set(adult ? MINOR_TAGS : MINOR_TAGS_SOFT);
  return ((json?.data?.Page?.media ?? []) as any[])
    .filter((m) => !(m.tags ?? []).some((t: any) => block.has(String(t.name).toLowerCase())))
    .filter((m) => (adult ? m.isAdult : !m.isAdult))
    .filter((m) => !adult || !/shishunki|loli|shota|\bjk\b|joshi ?kousei|chuugaku|shougaku|youjo|imouto/i.test(`${m.title?.romaji ?? ""} ${m.title?.english ?? ""}`))
    .map((m) => ({
      source: "anilist" as const,
      externalId: `anilist:${m.id}`,
      title: m.title?.english || m.title?.romaji || "Untitled",
      year: m.seasonYear ?? null,
      kind: "anime" as const,
      format: FORMAT[m.format] ?? m.format ?? null,
      posterUrl: m.coverImage?.large ?? null,
      backdropUrl: m.bannerImage ?? null,
      genres: m.genres ?? [],
      originalLanguage: COUNTRY_LANG[m.countryOfOrigin] ?? "Japanese",
      episodes: m.episodes ?? null,
      runtime: m.duration ?? null,
      quality: typeof m.averageScore === "number" ? m.averageScore / 10 : null,
      votes: m.popularity ?? null,
      imdbRating: null,
      imdbVotes: null,
      rottenTomatoes: null,
    }));
}
