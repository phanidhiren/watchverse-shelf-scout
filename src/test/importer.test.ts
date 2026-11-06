import { describe, expect, it } from "vitest";
import { parseCsv, planImport } from "@/lib/importer";

const me = "00000000-0000-0000-0000-000000000001";

describe("importer", () => {
  it("parses quoted CSV cells", () => {
    expect(parseCsv('title,genres\n"Steins;Gate","Sci-Fi; Thriller"\n"A ""quoted"", title",x')).toEqual([
      ["title", "genres"],
      ["Steins;Gate", "Sci-Fi; Thriller"],
      ['A "quoted", title', "x"],
    ]);
  });

  it("maps loose columns, normalises values and skips duplicates", () => {
    const csv = "Name,Type,Status,Score,Genres,Finished\nDeath Note,anime,completed,9.4,Thriller; Mystery,05/11/2026\nInterstellar,film,,4/5,,\ndeath note,Anime,,,,\n,Movie,,,,";
    const existing = [{ title: "Interstellar", external_id: null }] as any;
    const p = planImport(csv, "list.csv", me, existing);
    expect(p.rows).toHaveLength(1);
    expect(p.rows[0]).toMatchObject({
      title: "Death Note",
      category: "Anime",
      status: "Completed",
      rating: 9.4,
      genres: ["Thriller", "Mystery"],
      finished_at: "2026-11-05",
      user_id: me,
    });
    expect(p.skippedDup).toEqual(["Interstellar", "death note"]);
    expect(p.skippedBad).toBe(1);
  });

  it("reads a WATCHVERSE JSON export and never trusts ids/owners from the file", () => {
    const json = JSON.stringify([{ id: "x", user_id: "someone-else", title: "Loki", category: "Series", rating: 9.2, external_id: "tv:84958" }]);
    const p = planImport(json, "export.json", me, []);
    expect(p.rows[0]).toMatchObject({ title: "Loki", user_id: me, rating: 9.2, source: "tmdb" });
    expect((p.rows[0] as any).id).toBeUndefined();
  });
});
