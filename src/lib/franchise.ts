/* Franchise helpers: load a franchise (universe / TMDB collection / anime), match it to your library. */
import { useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { usePrefs } from "@/lib/prefs";
import { franchiseItems, movieCollections, type FranchiseItem } from "@/lib/media.functions";
import { aniListFranchise } from "@/lib/anilist";
import { normTitle, UNIVERSES } from "@/lib/universes";
import type { Entry } from "@/lib/entries";

export type FItem = FranchiseItem & { upcoming: boolean };
export type Franchise = { key: string; name: string; items: FItem[]; hasTimeline: boolean };

const today = () => new Date().toISOString().slice(0, 10);
const withUpcoming = (i: FranchiseItem): FItem => ({ ...i, upcoming: !i.releaseDate || i.releaseDate > today() });

export async function loadFranchise(key: string): Promise<Franchise> {
  if (key.startsWith("a:")) {
    const r = await aniListFranchise(Number(key.slice(2)));
    return {
      key,
      name: r.name,
      hasTimeline: false,
      items: r.items.map((a, i) =>
        withUpcoming({
          externalId: a.externalId,
          title: a.title,
          year: a.year,
          releaseDate: a.releaseDate,
          kind: "anime",
          format: a.format,
          posterUrl: a.posterUrl,
          backdropUrl: a.backdropUrl,
          overview: null,
          genres: a.genres,
          originalLanguage: "Japanese",
          episodes: a.episodes,
          runtime: a.runtime,
          rating: a.rating,
          order: i,
          timeline: null,
        }),
      ),
    };
  }
  if (key.startsWith("u:")) {
    const u = UNIVERSES.find((x) => x.key === key.slice(2));
    const parts = Math.max(1, Math.ceil((u?.items.length ?? 1) / 15));
    const res = await Promise.all(Array.from({ length: parts }, (_, p) => franchiseItems({ data: { key, part: p } })));
    const first = res[0]!;
    if (!first.ok) throw new Error(first.reason ?? "FAILED");
    return {
      key,
      name: first.name,
      hasTimeline: first.hasTimeline,
      items: res.flatMap((r) => r.items).map(withUpcoming),
    };
  }
  const r = await franchiseItems({ data: { key } });
  if (!r.ok) throw new Error(r.reason ?? "FAILED");
  return { key, name: r.name, hasTimeline: r.hasTimeline, items: r.items.map(withUpcoming) };
}

export function useFranchise(key: string | undefined) {
  return useQuery({
    queryKey: ["franchise", key],
    enabled: !!key,
    staleTime: 1000 * 60 * 60,
    retry: 1,
    queryFn: () => loadFranchise(key!),
  });
}

const baseId = (id: string | null | undefined) => (id ? id.replace(/:s\d+$/, "") : null);

/** For each franchise item, every library entry that is that title (seasons count as one show). */
export function matchLibrary(items: { externalId: string | null; title: string; year: number | null; kind: string }[], entries: Entry[]) {
  const byId = new Map<string, Entry[]>();
  const byTitle = new Map<string, Entry[]>();
  for (const e of entries) {
    const b = baseId(e.external_id);
    if (b) byId.set(b, [...(byId.get(b) ?? []), e]);
    const t = normTitle(e.title);
    byTitle.set(t, [...(byTitle.get(t) ?? []), e]);
  }
  return items.map((it) => {
    const hit = it.externalId ? byId.get(it.externalId) : undefined;
    if (hit?.length) return hit;
    const cands = byTitle.get(normTitle(it.title)) ?? [];
    return cands.filter((e) => {
      if (it.kind === "movie" && e.category !== "Movie") return false;
      if (it.kind !== "movie" && e.category === "Movie" && !/film|movie/i.test(String((it as any).format ?? ""))) return false;
      return !it.year || !e.year || Math.abs(e.year - it.year) <= 1;
    });
  });
}

export type ItemState = "watched" | "watching" | "planned" | "dropped" | "onhold" | "none";
export function stateOf(es: Entry[]): ItemState {
  if (!es.length) return "none";
  const st = es.map((e) => e.status);
  if (st.some((s) => s === "Completed" || s === "Rewatching")) return "watched";
  if (st.includes("Watching")) return "watching";
  if (st.includes("On hold")) return "onhold";
  if (st.includes("Dropped")) return "dropped";
  return "planned";
}

/** Universes you've started, computed locally (no network): watched count / released total. */
export function universeProgress(entries: Entry[]) {
  const t = today().slice(0, 4);
  return UNIVERSES.map((u) => {
    const released = u.items.filter((i) => String(i.year) <= t);
    const m = matchLibrary(
      released.map((i) => ({ externalId: null, title: i.title, year: i.year, kind: i.kind })),
      entries,
    );
    const watched = m.filter((es) => stateOf(es) === "watched").length;
    const touched = m.filter((es) => es.length).length;
    return { key: `u:${u.key}`, name: u.name, watched, touched, total: released.length };
  }).filter((p) => p.touched > 0);
}

/* ---------- Dashboard: franchises in progress ---------- */


export type Progress = { key: string; name: string; watched: number; total: number };

export function useFranchiseProgress(entries: Entry[]) {
  const { prefs, loaded, save } = usePrefs();
  const cache = (prefs.colCache ?? {}) as Record<string, [number, string, number] | 0>;
  const busy = useRef(false);
  const tried = useRef(new Set<string>());

  // Look up which TMDB collection your movies belong to (25 at a time, remembered on your account).
  useEffect(() => {
    if (!loaded || busy.current) return;
    const unknown = entries
      .filter((e) => e.category === "Movie" && /^movie:\d+$/.test(e.external_id ?? "") && !(e.external_id! in cache))
      .map((e) => e.external_id!)
      .filter((id) => !tried.current.has(id));
    if (!unknown.length) return;
    busy.current = true;
    unknown.slice(0, 75).forEach((id) => tried.current.add(id));
    (async () => {
      const next = { ...cache };
      for (let i = 0; i < Math.min(unknown.length, 75); i += 25) {
        const r = await movieCollections({ data: { ids: unknown.slice(i, i + 25) } }).catch(() => null);
        if (!r?.ok) break;
        for (const [id, v] of Object.entries(r.map)) next[id] = v ? [v.id, v.name, v.size] : 0;
      }
      if (Object.keys(next).length !== Object.keys(cache).length) save.mutate({ colCache: next });
      busy.current = false;
    })();
  }, [loaded, entries, cache, save]);

  return useMemo<Progress[]>(() => {
    const uni = universeProgress(entries);
    const inUniverse = new Set<string>();
    for (const u of UNIVERSES) for (const it of u.items) inUniverse.add(normTitle(it.title));
    const groups = new Map<number, { name: string; size: number; watched: number; titles: string[] }>();
    for (const e of entries) {
      const v = e.external_id ? cache[e.external_id] : undefined;
      if (!v) continue;
      const [cid, name, size] = v;
      const g = groups.get(cid) ?? { name, size, watched: 0, titles: [] };
      if (e.status === "Completed" || e.status === "Rewatching") g.watched++;
      g.titles.push(normTitle(e.title));
      groups.set(cid, g);
    }
    const cols: Progress[] = [...groups.entries()]
      .filter(([, g]) => g.size >= 2 && g.watched > 0 && !g.titles.every((t) => inUniverse.has(t)))
      .map(([cid, g]) => ({ key: `c:${cid}`, name: g.name, watched: Math.min(g.watched, g.size), total: g.size }));
    const all = [...uni.map((u) => ({ key: u.key, name: u.name, watched: u.watched, total: u.total })), ...cols].filter((p) => p.watched > 0);
    const open = all.filter((p) => p.watched < p.total).sort((a, b) => b.watched / b.total - a.watched / a.total || b.total - a.total);
    const done = all.filter((p) => p.watched >= p.total).sort((a, b) => b.total - a.total);
    return [...open, ...done].slice(0, 8);
  }, [entries, cache]);
}
