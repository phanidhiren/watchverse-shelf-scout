/* Hand-curated "universes" that TMDB doesn't group as one collection.
   Each item is matched to TMDB at runtime by title + year + kind (so no hard-coded ids can go stale).
   `t` = position in story/timeline order where that differs from release order. */

export type UItem = { title: string; year: number; kind: "movie" | "tv"; t?: number };
export type Universe = {
  key: string;
  name: string;
  aliases: string[];
  blurb: string;
  items: UItem[];
  hasTimeline?: boolean;
};

const m = (title: string, year: number, t?: number): UItem => (t == null ? { title, year, kind: "movie" } : { title, year, kind: "movie", t });
const s = (title: string, year: number, t?: number): UItem => (t == null ? { title, year, kind: "tv" } : { title, year, kind: "tv", t });

export const UNIVERSES: Universe[] = [
  {
    key: "mcu",
    name: "Marvel Cinematic Universe",
    aliases: ["marvel", "mcu", "avengers", "marvel studios", "infinity saga", "multiverse saga"],
    blurb: "Every MCU film and Marvel Studios series.",
    hasTimeline: true,
    items: [
      m("Iron Man", 2008, 3),
      m("The Incredible Hulk", 2008, 5),
      m("Iron Man 2", 2010, 4),
      m("Thor", 2011, 6),
      m("Captain America: The First Avenger", 2011, 1),
      m("The Avengers", 2012, 7),
      m("Iron Man 3", 2013, 9),
      m("Thor: The Dark World", 2013, 8),
      m("Captain America: The Winter Soldier", 2014, 10),
      m("Guardians of the Galaxy", 2014, 11),
      m("Avengers: Age of Ultron", 2015, 13),
      m("Ant-Man", 2015, 14),
      m("Captain America: Civil War", 2016, 15),
      m("Doctor Strange", 2016, 19),
      m("Guardians of the Galaxy Vol. 2", 2017, 12),
      m("Spider-Man: Homecoming", 2017, 18),
      m("Thor: Ragnarok", 2017, 20),
      m("Black Panther", 2018, 17),
      m("Avengers: Infinity War", 2018, 22),
      m("Ant-Man and the Wasp", 2018, 21),
      m("Captain Marvel", 2019, 2),
      m("Avengers: Endgame", 2019, 23),
      m("Spider-Man: Far From Home", 2019, 30),
      s("WandaVision", 2021, 25),
      s("The Falcon and the Winter Soldier", 2021, 27),
      s("Loki", 2021, 24),
      m("Black Widow", 2021, 16),
      s("What If...?", 2021, 26),
      m("Shang-Chi and the Legend of the Ten Rings", 2021, 28),
      m("Eternals", 2021, 29),
      s("Hawkeye", 2021, 32),
      m("Spider-Man: No Way Home", 2021, 31),
      s("Moon Knight", 2022, 33),
      m("Doctor Strange in the Multiverse of Madness", 2022, 34),
      s("Ms. Marvel", 2022, 35),
      m("Thor: Love and Thunder", 2022, 36),
      s("She-Hulk: Attorney at Law", 2022, 38),
      m("Black Panther: Wakanda Forever", 2022, 39),
      m("Ant-Man and the Wasp: Quantumania", 2023, 41),
      m("Guardians of the Galaxy Vol. 3", 2023, 42),
      s("Secret Invasion", 2023, 40),
      m("The Marvels", 2023, 44),
      s("Echo", 2024, 43),
      s("Agatha All Along", 2024, 45),
      m("Deadpool & Wolverine", 2024, 46),
      m("Captain America: Brave New World", 2025, 47),
      s("Daredevil: Born Again", 2025, 48),
      m("Thunderbolts*", 2025, 49),
      s("Ironheart", 2025, 50),
      m("The Fantastic Four: First Steps", 2025, 51),
      m("Spider-Man: Brand New Day", 2026, 52),
      m("Avengers: Doomsday", 2026, 53),
    ],
  },
  {
    key: "xmen",
    name: "X-Men (Fox) universe",
    aliases: ["x-men", "xmen", "x men", "wolverine", "deadpool", "mutants"],
    blurb: "Fox's X-Men films, Wolverine and Deadpool.",
    hasTimeline: true,
    items: [
      m("X-Men", 2000, 6),
      m("X2", 2003, 7),
      m("X-Men: The Last Stand", 2006, 8),
      m("X-Men Origins: Wolverine", 2009, 2),
      m("X-Men: First Class", 2011, 1),
      m("The Wolverine", 2013, 9),
      m("X-Men: Days of Future Past", 2014, 3),
      m("Deadpool", 2016, 11),
      m("X-Men: Apocalypse", 2016, 4),
      m("Logan", 2017, 13),
      m("Deadpool 2", 2018, 12),
      m("Dark Phoenix", 2019, 5),
      m("The New Mutants", 2020, 10),
      m("Deadpool & Wolverine", 2024, 14),
    ],
  },
  {
    key: "spiderman",
    name: "Spider-Man (all films)",
    aliases: ["spider-man", "spiderman", "spider man", "spider-verse", "spiderverse"],
    blurb: "Raimi, Amazing, MCU and Spider-Verse films.",
    items: [
      m("Spider-Man", 2002),
      m("Spider-Man 2", 2004),
      m("Spider-Man 3", 2007),
      m("The Amazing Spider-Man", 2012),
      m("The Amazing Spider-Man 2", 2014),
      m("Spider-Man: Homecoming", 2017),
      m("Spider-Man: Into the Spider-Verse", 2018),
      m("Spider-Man: Far From Home", 2019),
      m("Spider-Man: No Way Home", 2021),
      m("Spider-Man: Across the Spider-Verse", 2023),
      m("Spider-Man: Brand New Day", 2026),
    ],
  },
  {
    key: "dceu",
    name: "DC Extended Universe",
    aliases: ["dc", "dceu", "justice league", "batman", "superman", "wonder woman", "dc universe"],
    blurb: "The Snyder-era DC films, 2013–2023.",
    items: [
      m("Man of Steel", 2013),
      m("Batman v Superman: Dawn of Justice", 2016),
      m("Suicide Squad", 2016),
      m("Wonder Woman", 2017),
      m("Justice League", 2017),
      m("Aquaman", 2018),
      m("Shazam!", 2019),
      m("Birds of Prey (and the Fantabulous Emancipation of One Harley Quinn)", 2020),
      m("Wonder Woman 1984", 2020),
      m("Zack Snyder's Justice League", 2021),
      m("The Suicide Squad", 2021),
      m("Black Adam", 2022),
      m("Shazam! Fury of the Gods", 2023),
      m("The Flash", 2023),
      m("Blue Beetle", 2023),
      m("Aquaman and the Lost Kingdom", 2023),
    ],
  },
  {
    key: "conjuring",
    name: "The Conjuring Universe",
    aliases: ["conjuring", "annabelle", "the nun", "warren"],
    blurb: "The Conjuring, Annabelle and The Nun films.",
    hasTimeline: true,
    items: [
      m("The Conjuring", 2013, 6),
      m("Annabelle", 2014, 5),
      m("The Conjuring 2", 2016, 8),
      m("Annabelle: Creation", 2017, 2),
      m("The Nun", 2018, 1),
      m("The Curse of La Llorona", 2019, 4),
      m("Annabelle Comes Home", 2019, 7),
      m("The Conjuring: The Devil Made Me Do It", 2021, 9),
      m("The Nun II", 2023, 3),
      m("The Conjuring: Last Rites", 2025, 10),
    ],
  },
  {
    key: "monsterverse",
    name: "MonsterVerse",
    aliases: ["godzilla", "kong", "monsterverse", "monarch"],
    blurb: "Legendary's Godzilla and Kong films.",
    items: [
      m("Godzilla", 2014),
      m("Kong: Skull Island", 2017),
      m("Godzilla: King of the Monsters", 2019),
      m("Godzilla vs. Kong", 2021),
      s("Monarch: Legacy of Monsters", 2023),
      m("Godzilla x Kong: The New Empire", 2024),
    ],
  },
  {
    key: "wizarding",
    name: "Wizarding World",
    aliases: ["harry potter", "wizarding world", "fantastic beasts", "hogwarts", "potter"],
    blurb: "Harry Potter and Fantastic Beasts.",
    hasTimeline: true,
    items: [
      m("Harry Potter and the Philosopher's Stone", 2001, 4),
      m("Harry Potter and the Chamber of Secrets", 2002, 5),
      m("Harry Potter and the Prisoner of Azkaban", 2004, 6),
      m("Harry Potter and the Goblet of Fire", 2005, 7),
      m("Harry Potter and the Order of the Phoenix", 2007, 8),
      m("Harry Potter and the Half-Blood Prince", 2009, 9),
      m("Harry Potter and the Deathly Hallows: Part 1", 2010, 10),
      m("Harry Potter and the Deathly Hallows: Part 2", 2011, 11),
      m("Fantastic Beasts and Where to Find Them", 2016, 1),
      m("Fantastic Beasts: The Crimes of Grindelwald", 2018, 2),
      m("Fantastic Beasts: The Secrets of Dumbledore", 2022, 3),
    ],
  },
  {
    key: "lcu",
    name: "Lokesh Cinematic Universe (LCU)",
    aliases: ["lcu", "lokesh", "lokesh kanagaraj", "kaithi", "vikram", "leo"],
    blurb: "Lokesh Kanagaraj's connected Tamil films.",
    items: [m("Kaithi", 2019), m("Vikram", 2022), m("Leo", 2023)],
  },
  {
    key: "yrf-spy",
    name: "YRF Spy Universe",
    aliases: ["spy universe", "yrf", "tiger", "pathaan", "war"],
    blurb: "Tiger, War and Pathaan.",
    items: [
      m("Ek Tha Tiger", 2012),
      m("Tiger Zinda Hai", 2017),
      m("War", 2019),
      m("Pathaan", 2023),
      m("Tiger 3", 2023),
      m("War 2", 2025),
    ],
  },
  {
    key: "cop-universe",
    name: "Rohit Shetty Cop Universe",
    aliases: ["cop universe", "singham", "simmba", "sooryavanshi", "rohit shetty"],
    blurb: "Singham, Simmba and Sooryavanshi.",
    items: [
      m("Singham", 2011),
      m("Singham Returns", 2014),
      m("Simmba", 2018),
      m("Sooryavanshi", 2021),
      m("Singham Again", 2024),
    ],
  },
  {
    key: "hitverse",
    name: "HITverse",
    aliases: ["hit", "hitverse", "hit verse", "homicide intervention team"],
    blurb: "Sailesh Kolanu's HIT case files.",
    items: [m("HIT: The First Case", 2020), m("HIT: The 2nd Case", 2022), m("HIT: The Third Case", 2025)],
  },
];

export function normTitle(t: string) {
  return t
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Universes whose name, aliases or member titles match the query. */
export function matchUniverses(q: string) {
  const n = normTitle(q);
  if (n.length < 2) return [];
  return UNIVERSES.filter(
    (u) =>
      normTitle(u.name).includes(n) ||
      u.aliases.some((a) => normTitle(a) === n || (n.length >= 4 && normTitle(a).includes(n))) ||
      (n.length >= 4 && u.items.some((i) => normTitle(i.title).includes(n))),
  );
}
