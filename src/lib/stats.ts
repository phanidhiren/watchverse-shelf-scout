import type { Entry } from "./entries";

/** Episodes (or 1 for a film) the person has actually watched for this entry. */
export function episodesWatched(e: Entry) {
  const isFilm = !e.total_episodes && (e.category === "Movie" || /film/i.test(e.format ?? ""));
  if (e.status === "Plan to watch") return 0;
  if (isFilm) return e.status === "Completed" || e.status === "Rewatching" ? 1 : 0;
  if (e.status === "Completed") return e.total_episodes ?? e.episode ?? 1;
  return e.episode ?? 0;
}

/** Minutes watched for one entry (runtime × episodes; rewatches counted once). */
export function minutesWatched(e: Entry) {
  return (e.runtime_minutes ?? 0) * episodesWatched(e);
}

function localDay(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Consecutive days (ending today or yesterday) with at least one logged/updated entry. */
export function streaks(entries: Entry[]) {
  const days = new Set<string>();
  for (const e of entries) {
    days.add(localDay(e.created_at));
    days.add(localDay(e.updated_at));
  }
  const sorted = [...days].sort();
  let best = 0, run = 0, prev: string | null = null;
  for (const d of sorted) {
    if (prev && (new Date(d).getTime() - new Date(prev).getTime()) / 864e5 === 1) run += 1;
    else run = 1;
    best = Math.max(best, run);
    prev = d;
  }
  // current streak
  let cur = 0;
  const day = new Date();
  if (!days.has(localDay(day.toISOString()))) day.setDate(day.getDate() - 1);
  while (days.has(localDay(day.toISOString()))) {
    cur += 1;
    day.setDate(day.getDate() - 1);
  }
  return { current: cur, best };
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type Range = "month" | "year" | "all";

function inRange(e: Entry, range: Range) {
  if (range === "all") return true;
  const when = new Date(e.finished_at ?? e.started_at ?? e.created_at);
  const now = new Date();
  if (range === "year") return when.getFullYear() === now.getFullYear();
  return when.getFullYear() === now.getFullYear() && when.getMonth() === now.getMonth();
}

export function computeStats(all: Entry[], range: Range) {
  const entries = all.filter((e) => inRange(e, range));
  const rated = entries.filter((e) => e.rating != null);
  const minutes = entries.reduce((a, e) => a + minutesWatched(e), 0);
  const episodes = entries.reduce((a, e) => a + (e.category === "Movie" ? 0 : episodesWatched(e)), 0);
  const animeEps = entries
    .filter((e) => e.category === "Anime")
    .reduce((a, e) => a + episodesWatched(e), 0);

  const byCat = new Map<string, number>();
  for (const e of entries) byCat.set(e.category, (byCat.get(e.category) ?? 0) + 1);

  const dist = Array.from({ length: 10 }, () => 0);
  for (const e of rated) {
    const i = Math.min(9, Math.max(0, Math.ceil(Number(e.rating)) - 1));
    dist[i] = (dist[i] ?? 0) + 1;
  }

  // Hours per month for the current calendar year.
  const year = new Date().getFullYear();
  const monthHours = Array.from({ length: 12 }, () => 0);
  for (const e of all) {
    const when = new Date(e.finished_at ?? e.started_at ?? e.created_at);
    if (when.getFullYear() === year) {
      const mi = when.getMonth();
      monthHours[mi] = (monthHours[mi] ?? 0) + minutesWatched(e) / 60;
    }
  }

  const count = (key: (e: Entry) => (string | null | undefined)[]) => {
    const m = new Map<string, number>();
    for (const e of entries) for (const k of key(e)) if (k) m.set(k, (m.get(k) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };

  const thisMonth = all.filter((e) => inRange(e, "month")).length;
  return {
    total: entries.length,
    hours: Math.round(minutes / 60),
    days: Math.round((minutes / 60 / 24) * 10) / 10,
    avg: rated.length ? (rated.reduce((a, e) => a + Number(e.rating), 0) / rated.length).toFixed(1) : "—",
    episodes,
    animeShare: episodes ? Math.round((animeEps / episodes) * 100) : 0,
    byCat: [...byCat.entries()].sort((a, b) => b[1] - a[1]),
    dist,
    monthHours,
    genres: count((e) => e.genres ?? []).slice(0, 6),
    langs: count((e) => [e.original_language]).slice(0, 5),
    thisMonth,
    ...streaks(all),
  };
}
