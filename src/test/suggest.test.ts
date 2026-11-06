import { test, expect } from "vitest";
import { buildProfile, pickSeeds, rankSuggestions } from "@/lib/suggest";
const now = new Date().toISOString();
const E = (o: any) => ({ id: o.title, source: "tmdb", external_id: null, rating: null, status: "Completed", category: "Movie", genres: [], tags: [], original_language: "English", liked_text: null, disliked_text: null, favourite_characters: [], created_at: now, updated_at: now, ...o });
const H = (o: any) => ({ source: "tmdb", kind: "tv", format: "TV series", posterUrl: null, backdropUrl: null, genres: [], originalLanguage: "en", episodes: null, runtime: null, quality: 7.5, year: 2020, ...o });
test("ranks, explains, filters, excludes", () => {
  const mine = [
    E({ title: "Death Note", source: "anilist", external_id: "anilist:1535", category: "Anime", rating: 10, genres: ["Mystery", "Psychological", "Thriller"], original_language: "Japanese", liked_text: "the mystery and mind games" }),
    E({ title: "Farzi", external_id: "tv:1", category: "Series", rating: 9, genres: ["Crime", "Drama"], original_language: "Hindi" }),
    E({ title: "She-Hulk", external_id: "tv:2", category: "Series", rating: 5, genres: ["Comedy", "Action & Adventure"] }),
    E({ title: "Interstellar", external_id: "movie:157336", rating: 9.5, genres: ["Science Fiction", "Drama"] }),
    E({ title: "Hangover", external_id: "movie:9", rating: 8, genres: ["Comedy"] }),
  ];
  const p = buildProfile(mine as any);
  const seeds = pickSeeds(mine as any, "Any");
  console.log("seeds", seeds.map((s) => s.entry.title + ":" + s.weight.toFixed(2)).join(", "));
  const bySeed = {
    "anilist:1535": [H({ source: "anilist", kind: "anime", format: "Anime series", externalId: "anilist:19", title: "Monster", genres: ["Mystery", "Psychological", "Thriller"], originalLanguage: "Japanese", episodes: 74 })],
    "tv:1": [H({ externalId: "tv:50", title: "Paatal Lok", genres: ["Crime", "Drama"], originalLanguage: "hi" }), H({ externalId: "tv:2", title: "She-Hulk dup", genres: ["Comedy"] })],
    "movie:157336": [H({ kind: "movie", format: "Film", externalId: "movie:77", title: "Arrival", genres: ["Science Fiction", "Drama", "Mystery"] }), H({ externalId: "tv:51", title: "Comedy Show", genres: ["Comedy"], quality: 6 })],
  } as any;
  const exclude = new Set(mine.map((e) => e.external_id).filter(Boolean) as string[]);
  const all = rankSuggestions({ bySeed, seeds, profile: p, exclude, rejectedGenres: new Map(), filters: { cat: "Any", lang: "Any", genre: "Any", mood: "Any", length: "Any" } });
  for (const s of all) console.log(s.match + "%", s.title, "—", s.why);
  expect(all.find((s) => s.title === "She-Hulk dup")).toBeUndefined();
  const anime = rankSuggestions({ bySeed, seeds, profile: p, exclude, rejectedGenres: new Map(), filters: { cat: "Anime", lang: "Any", genre: "Any", mood: "Any", length: "Any" } });
  expect(anime.map((s) => s.title)).toEqual(["Monster"]);
  const film = rankSuggestions({ bySeed, seeds, profile: p, exclude, rejectedGenres: new Map(), filters: { cat: "Any", lang: "Any", genre: "Any", mood: "Mind-bending", length: "Movie" } });
  expect(film.map((s) => s.title)).toEqual(["Arrival"]);
  expect(all[all.length - 1]!.title).toBe("Comedy Show");
});
