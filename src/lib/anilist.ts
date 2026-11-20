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

/** 18+ genre choices: "Hentai" = all adult anime, "18+ Romance" etc. = adult anime that also carry that genre. */
export const ADULT_SUBGENRES = ["Romance", "Comedy", "Drama", "Fantasy", "Action", "Horror", "Mystery", "Sci-Fi", "Supernatural"];
export const ADULT_GENRES = ["Hentai", ...ADULT_SUBGENRES.map((g) => `18+ ${g}`)];
export const isAdultGenre = (g: string) => ADULT_GENRES.includes(g);
const adultSub = (g: string) => (g.startsWith("18+ ") ? g.slice(4) : null);

export async function discoverAniList(opts: { genre: string; moodGenres: string[]; length: string }) {
  const adult = isAdultGenre(opts.genre);
  const sub = adultSub(opts.genre);
  const anilistGenres = new Set([
    "Action", "Adventure", "Comedy", "Drama", "Ecchi", "Fantasy", "Hentai", "Horror", "Mahou Shoujo", "Mecha",
    "Music", "Mystery", "Psychological", "Romance", "Sci-Fi", "Slice of Life", "Sports", "Supernatural", "Thriller",
  ]);
  const vars: Record<string, unknown> = {
    adult,
    pop: adult ? 400 : 4000,
  };
  if (opts.genre !== "Any") {
    if (!adult && !anilistGenres.has(opts.genre)) return [];
    if (!adult) vars["genre"] = opts.genre;
    else if (sub) vars["genre"] = sub;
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

/* ---------- Anime franchises: walk sequels / prequels / side stories / spin-offs ---------- */

const FRANCHISE_REL = new Set(["SEQUEL", "PREQUEL", "SIDE_STORY", "PARENT", "SPIN_OFF", "ALTERNATIVE", "SUMMARY"]);
const KEEP_REL_FROM_ROOT = new Set(["SEQUEL", "PREQUEL", "SIDE_STORY", "PARENT", "SPIN_OFF"]);
const ANIME_FORMATS = new Set(["TV", "TV_SHORT", "MOVIE", "OVA", "ONA", "SPECIAL"]);

export type AniFranchiseItem = {
  externalId: string;
  title: string;
  year: number | null;
  releaseDate: string | null;
  format: string | null;
  posterUrl: string | null;
  backdropUrl: string | null;
  genres: string[];
  episodes: number | null;
  runtime: number | null;
  rating: number | null;
  isAdult: boolean;
};

export async function aniListFranchise(rootId: number, max = 60) {
  const seen = new Map<number, any>();
  let frontier = [rootId];
  for (let depth = 0; depth < 6 && frontier.length && seen.size < max; depth++) {
    const batch = frontier.filter((id) => !seen.has(id)).slice(0, 25);
    if (!batch.length) break;
    const body = batch
      .map(
        (id, i) => `n${i}: Media(id: ${id}, type: ANIME) {
          id isAdult title { romaji english } format episodes duration genres seasonYear averageScore
          startDate { year month day } coverImage { large } bannerImage
          relations { edges { relationType(version: 2) node { id type format } } }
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
    const next: number[] = [];
    batch.forEach((_id, i) => {
      const n = json?.data?.[`n${i}`];
      if (!n) return;
      seen.set(n.id, n);
      for (const e of n.relations?.edges ?? []) {
        const rel = e.relationType;
        const node = e.node;
        if (!node || node.type !== "ANIME" || !ANIME_FORMATS.has(node.format)) continue;
        if (!(depth === 0 ? KEEP_REL_FROM_ROOT : FRANCHISE_REL).has(rel)) continue;
        if (rel === "ALTERNATIVE" || rel === "SUMMARY") continue; // recaps / alternate retellings stay out
        if (!seen.has(node.id)) next.push(node.id);
      }
    });
    frontier = [...new Set(next)];
  }
  const items: AniFranchiseItem[] = [...seen.values()]
    .filter((m) => !m.isAdult)
    .map((m) => {
      const d = m.startDate ?? {};
      const date = d.year ? `${d.year}-${String(d.month ?? 1).padStart(2, "0")}-${String(d.day ?? 1).padStart(2, "0")}` : null;
      return {
        externalId: `anilist:${m.id}`,
        title: m.title?.english || m.title?.romaji || "Untitled",
        year: d.year ?? m.seasonYear ?? null,
        releaseDate: date,
        format: FORMAT[m.format] ?? m.format ?? null,
        posterUrl: m.coverImage?.large ?? null,
        backdropUrl: m.bannerImage ?? null,
        genres: m.genres ?? [],
        episodes: m.episodes ?? null,
        runtime: m.duration ?? null,
        rating: typeof m.averageScore === "number" ? m.averageScore / 10 : null,
        isAdult: !!m.isAdult,
      };
    })
    .sort((a, b) => String(a.releaseDate ?? "9999").localeCompare(String(b.releaseDate ?? "9999")));
  const root = seen.get(rootId);
  const name = root?.title?.english || root?.title?.romaji || "Anime";
  return { name, items };
}


/* ---------- Details for one anime (Suggest "details" view) ---------- */

export type AniDetail = {
  overview: string | null;
  studio: string | null;
  status: string | null;
  season: string | null;
  trailerKey: string | null;
  url: string;
  characters: { name: string; image: string | null }[];
};

export async function aniListDetail(id: number): Promise<AniDetail | null> {
  const query = `query($id:Int){ Media(id:$id,type:ANIME){
    description(asHtml:false) status season seasonYear siteUrl
    studios(isMain:true){ nodes{ name } }
    trailer{ id site }
    characters(sort:[ROLE,FAVOURITES_DESC],perPage:8){ nodes{ name{ full } image{ medium } } }
  } }`;
  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ query, variables: { id } }),
    });
    if (!res.ok) return null;
    const m = (await res.json())?.data?.Media;
    if (!m) return null;
    const clean = (m.description ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").trim();
    return {
      overview: clean || null,
      studio: m.studios?.nodes?.[0]?.name ?? null,
      status: m.status ? String(m.status).replace(/_/g, " ").toLowerCase() : null,
      season: m.season && m.seasonYear ? `${String(m.season).charAt(0)}${String(m.season).slice(1).toLowerCase()} ${m.seasonYear}` : null,
      trailerKey: m.trailer?.site === "youtube" ? m.trailer.id : null,
      url: m.siteUrl,
      characters: (m.characters?.nodes ?? []).map((c: any) => ({ name: c.name?.full, image: c.image?.medium ?? null })).filter((c: any) => c.name),
    };
  } catch {
    return null;
  }
}
