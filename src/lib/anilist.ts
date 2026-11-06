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
