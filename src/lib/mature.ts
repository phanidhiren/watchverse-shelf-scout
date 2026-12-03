/*
 * The single "18+" group on Suggest Me. Hentai is adult anime from AniList;
 * the rest are mature (non-sexual) categories that under-18s shouldn't see.
 * Content sexualising minors is filtered out everywhere (see anilist.ts).
 */
export const MATURE_GENRES = ["Hentai", "Gore & blood", "Violence", "A-rated (adults only)"] as const;
export const isMatureGenre = (g: string) => (MATURE_GENRES as readonly string[]).includes(g);

/** AniList tags used for the mature anime categories. */
export const MATURE_ANI_TAGS: Record<string, string[]> = {
  "Gore & blood": ["Gore", "Body Horror", "Torture", "Cannibalism"],
  Violence: ["Gore", "Torture", "War", "Revenge"],
};

/** TMDB keyword names searched for the mature film/series categories. */
export const MATURE_TMDB_KEYWORDS: Record<string, string[]> = {
  "Gore & blood": ["gore", "splatter", "blood", "body horror"],
  Violence: ["violence", "brutality", "extreme violence", "revenge"],
};

/** Which sources each mature category uses. */
export const MATURE_SOURCES: Record<string, { tmdb: boolean; ani: boolean }> = {
  Hentai: { tmdb: false, ani: true },
  "Gore & blood": { tmdb: true, ani: true },
  Violence: { tmdb: true, ani: true },
  "A-rated (adults only)": { tmdb: true, ani: false },
};
