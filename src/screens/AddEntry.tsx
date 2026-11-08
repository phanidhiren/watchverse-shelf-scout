// @ts-nocheck
/* Generated from the WATCHVERSE design file — wired to real data. */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { cssStr } from "./dc";
import "./add.css";
import { searchAniList, langName, LANG_NAMES } from "@/lib/anilist";
import { tmdbSearch, tmdbDetails } from "@/lib/media.functions";
import { RatingSlider } from "@/components/RatingSlider";
import { titleKey } from "@/lib/social";
import { animatedCharacters, castFor } from "@/lib/characters";
import {
  useEntry,
  useSaveEntry,
  useBulkInsert,
  useEntries,
  CATEGORIES,
  STATUSES,
  SUB_KEYS,
  subLabel,
  getSubs,
  getChars,
  accentFor,
} from "@/lib/entries";

const FORMATS = [
  "Anime series",
  "Anime film",
  "Anime special",
  "OVA",
  "Film",
  "TV series",
  "Mini-series",
  "Documentary",
  "Short",
];
const LIKE_TAGS = [
  "Great story", "Plot twists", "Amazing characters", "Mind games", "Action scenes", "Funny", "Emotional",
  "Romance", "Soundtrack", "Visuals", "Acting", "World-building", "Great ending", "Rewatchable",
];
const DISLIKE_TAGS = [
  "Slow pacing", "Weak ending", "Too long", "Predictable", "Boring middle", "Filler episodes",
  "Bad CGI", "Cringe dialogue", "Confusing", "Too dark", "Weak villain",
];
const LAST_PLATFORM_KEY = "wv_last_platform";
const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const PLATFORMS = ["Netflix", "Prime Video", "Crunchyroll", "JioHotstar", "SonyLIV", "ZEE5", "YouTube", "Cinema", "Other"];
const LANGS = [...new Set(Object.values(LANG_NAMES))].sort();

function useDebounced<T>(value: T, ms: number) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * Parse a pasted list: one title per line. Bullets / numbering are ignored.
 * Optional rating at the end ("Death Note - 9.5", "Interstellar 8.2/10")
 * and optional year in brackets ("Dune (2021)").
 */
function parsePasted(text: string) {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:[-*•·]+|\d+[.)])\s*/, "").trim())
    .filter(Boolean)
    .map((line) => {
      let title = line;
      let rating: number | null = null;
      const r = /[\s\-–—:|,]+(\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*10)?\s*(?:⭐|★)?$/.exec(title);
      if (r && Number(r[1]) <= 10) {
        rating = Math.round(Number(r[1]) * 10) / 10;
        title = title.slice(0, r.index).trim();
      }
      let year: number | null = null;
      const y = /\((\d{4})\)\s*$/.exec(title);
      if (y) {
        year = Number(y[1]);
        title = title.slice(0, y.index).trim();
      }
      return { title: title.replace(/[\s\-–—:|,]+$/, ""), rating, year };
    })
    .filter((x) => x.title.length > 0)
    .slice(0, 60);
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Best search hit for one pasted line (exact titles and matching years win). */
async function bestMatch(item: { title: string; year: number | null }) {
  const [ani, tm] = await Promise.allSettled([searchAniList(item.title), tmdbSearch({ data: { q: item.title } })]);
  const aniHits = ani.status === "fulfilled" ? ani.value : [];
  const tmHits = tm.status === "fulfilled" && tm.value.ok ? tm.value.hits : [];
  const want = norm(item.title);
  const score = (h: any, idx: number) => {
    let s = 0;
    const t = norm(h.title);
    if (t === want) s += 6;
    else if (t.startsWith(want) || want.startsWith(t)) s += 2;
    if (item.year && h.year === item.year) s += 4;
    s -= idx * 0.5; // earlier results are better matches
    return s;
  };
  const ranked = [
    ...aniHits.map((h, i) => ({ h, s: score(h, i) + 0.5 })), // slight anime preference on ties
    ...tmHits.map((h, i) => ({ h, s: score(h, i) })),
  ].sort((a, b) => b.s - a.s);
  return ranked[0] && ranked[0].s > -1 ? ranked[0].h : null;
}

const emptySubs = () => Object.fromEntries(SUB_KEYS.map((k) => [k, null]));

/** Season / episode only make sense for episodic titles. */
const isEpisodic = (cat: string, format: string) => cat !== "Movie" && !/film|short/i.test(format || "");

/** Default category / format for a search hit. */
function hitDefaults(hit: any) {
  if (hit.source === "anilist")
    return { cat: "Anime", format: hit.format ?? "Anime series", lang: hit.originalLanguage ?? "Japanese" };
  const tv = hit.kind === "tv";
  return { cat: tv ? "Series" : "Movie", format: tv ? "TV series" : "Film", lang: langName(hit.originalLanguage) ?? "" };
}

export default function AddEntryScreen() {
  const navigate = useNavigate();
  const { id: editId } = useSearch({ strict: false }) as { id?: string };
  const { data: existing } = useEntry(editId);
  const save = useSaveEntry();

  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [likedTags, setLikedTags] = useState<string[]>([]);
  const [dislikedTags, setDislikedTags] = useState<string[]>([]);
  const [openTake, setOpenTake] = useState(false);
  const [openMore, setOpenMore] = useState(false);
  const [subsOpen, setSubsOpen] = useState(false);
  const bulkSave = useBulkInsert();
  const { data: library = [] } = useEntries();
  // One entry per title: same TMDB/AniList id, or same title when added manually.
  const libByKey = useMemo(() => new Map(library.map((e) => [titleKey(e), e])), [library]);
  const inLibrary = (externalId: string | null, t: string) =>
    libByKey.get(externalId || "t:" + t.trim().toLowerCase());
  const [batch, setBatch] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 350);
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [tmdbNote, setTmdbNote] = useState<string | null>(null);
  const [sel, setSel] = useState<any | null>(null);
  const [manual, setManual] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [chars, setChars] = useState<any[]>([]);
  // Edit mode: the search box is folded until you choose to change the title.
  const [changing, setChanging] = useState(false);
  // Guards against an older cast lookup finishing after a newer one.
  const castReq = useRef(0);

  // form fields
  const [title, setTitle] = useState("");
  const [year, setYear] = useState<number | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [backdrop, setBackdrop] = useState<string | null>(null);
  const [source, setSource] = useState<"tmdb" | "anilist" | "manual">("manual");
  const [externalId, setExternalId] = useState<string | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [cat, setCat] = useState("Anime");
  const [status, setStatus] = useState("Completed");
  const [format, setFormat] = useState("Anime series");
  const [lang, setLang] = useState("Japanese");
  const [watchedIn, setWatchedIn] = useState<string | null>("Sub");
  const [platform, setPlatform] = useState("");
  const [season, setSeason] = useState("");
  const [episode, setEpisode] = useState("");
  const [totalEps, setTotalEps] = useState<number | null>(null);
  const [runtime, setRuntime] = useState<number | null>(null);
  const [started, setStarted] = useState("");
  const [finished, setFinished] = useState("");
  const [genres, setGenres] = useState<string[]>([]);
  const [genreOn, setGenreOn] = useState<string[]>([]);
  const [metaGenres, setMetaGenres] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string | null>(null);
  const [subs, setSubs] = useState<Record<string, number | null>>(emptySubs());
  const [liked, setLiked] = useState("");
  const [disliked, setDisliked] = useState("");
  const [favs, setFavs] = useState<any[]>([]);
  const [spoiler, setSpoiler] = useState("");
  const [spoilFocus, setSpoilFocus] = useState(false);
  const prefilled = useRef(false);

  // New entries remember the last platform you used.
  useEffect(() => {
    if (editId) return;
    try {
      const p = localStorage.getItem(LAST_PLATFORM_KEY);
      if (p) setPlatform(p);
    } catch {}
  }, [editId]);

  // Edit mode: prefill once from the saved entry.
  useEffect(() => {
    if (!existing || prefilled.current) return;
    prefilled.current = true;
    const e = existing;
    setTitle(e.title);
    setYear(e.year);
    setPoster(e.poster_url);
    setBackdrop(e.backdrop_url);
    setSource(e.source as any);
    setExternalId(e.external_id);
    setRating(e.rating == null ? null : Number(e.rating));
    setCat(e.category);
    setStatus(e.status);
    setFormat(e.format ?? "");
    setLang(e.original_language ?? "");
    setWatchedIn(e.watched_in);
    setPlatform(e.platform ?? "");
    setSeason(e.season ? String(e.season) : "");
    setEpisode(e.episode ? String(e.episode) : "");
    setTotalEps(e.total_episodes);
    setRuntime(e.runtime_minutes ?? null);
    setStarted(e.started_at ?? "");
    setFinished(e.finished_at ?? "");
    const g = [...(e.genres ?? []), ...(e.tags ?? [])];
    setMetaGenres(e.genres ?? []);
    setGenres(g);
    setGenreOn(g);
    const savedSubs = getSubs(e);
    setSubs({ ...emptySubs(), ...savedSubs });
    setSubsOpen(Object.keys(savedSubs).length > 0);
    setLikedTags(e.liked_tags ?? []);
    setDislikedTags(e.disliked_tags ?? []);
    setOpenTake(!!(e.liked_tags?.length || e.disliked_tags?.length || e.liked_text || e.disliked_text));
    setLiked(e.liked_text ?? "");
    setDisliked(e.disliked_text ?? "");
    const saved = getChars(e);
    setFavs(saved);
    setChars(saved);
    // Load the full cast so you can pick more favourites while editing.
    if (e.external_id && e.source !== "manual") {
      const req = ++castReq.current;
      setLoadingDetails(true);
      castFor(e)
        .then((cast) => {
          if (req !== castReq.current) return;
          const have = new Set(saved.map((c) => c.name.toLowerCase()));
          setChars([...saved, ...cast.filter((c) => !have.has(c.name.toLowerCase()))]);
        })
        .catch(() => {})
        .finally(() => req === castReq.current && setLoadingDetails(false));
    }
    setSpoiler(e.spoiler_notes ?? "");
    setManual(true);
    setSel({ title: e.title, posterUrl: e.poster_url, meta: "Editing your entry" });
  }, [existing]);

  // Search AniList (browser) + TMDB (server) together.
  useEffect(() => {
    if (editId && !changing) return;
    const term = dq.trim();
    if (term.length < 2) {
      setResults([]);
      setTmdbNote(null);
      return;
    }
    const ctrl = new AbortController();
    setSearching(true);
    Promise.allSettled([searchAniList(term, ctrl.signal), tmdbSearch({ data: { q: term } })])
      .then(([ani, tm]) => {
        if (ctrl.signal.aborted) return;
        const aniHits = ani.status === "fulfilled" ? ani.value : [];
        let tmHits: any[] = [];
        if (tm.status === "fulfilled" && tm.value.ok) {
          tmHits = tm.value.hits;
          setTmdbNote(null);
        } else {
          const reason = tm.status === "fulfilled" && !tm.value.ok ? tm.value.reason : "";
          setTmdbNote(
            reason === "TMDB_KEY_MISSING"
              ? "Movie & series search needs the TMDB key — anime search still works."
              : reason === "TMDB_KEY_INVALID"
                ? "The TMDB key looks wrong — check TMDB_API_KEY in Lovable secrets."
                : "Movie & series search is unavailable right now — anime search still works.",
          );
        }
        // Interleave so both sources show near the top.
        const merged: any[] = [];
        for (let i = 0; i < Math.max(aniHits.length, tmHits.length); i++) {
          if (tmHits[i]) merged.push(tmHits[i]);
          if (aniHits[i]) merged.push(aniHits[i]);
        }
        setResults(merged.slice(0, 10));
      })
      .finally(() => !ctrl.signal.aborted && setSearching(false));
    return () => ctrl.abort();
  }, [dq, editId, changing]);

  async function pick(hit: any) {
    const req = ++castReq.current;
    if (editId) {
      setChanging(false);
      setQ("");
    }
    setSel(hit);
    setManual(false);
    setTitle(hit.title);
    setYear(hit.year);
    setPoster(hit.posterUrl);
    setBackdrop(hit.backdropUrl);
    setSource(hit.source);
    // Re-picking the same title (e.g. to refresh the poster) keeps your favourites.
    const kept = hit.externalId === externalId ? favs : [];
    const withKept = (cast: any[]) => {
      const have = new Set(kept.map((c: any) => c.name.toLowerCase()));
      return [...kept, ...cast.filter((c: any) => !have.has(c.name.toLowerCase()))];
    };
    setExternalId(hit.externalId);
    setFavs(kept);
    if (hit.source === "anilist") {
      setCat("Anime");
      setFormat(hit.format ?? "Anime series");
      setLang(hit.originalLanguage ?? "Japanese");
      setWatchedIn("Sub");
      setTotalEps(hit.episodes);
      setRuntime(hit.duration ?? null);
      setGenres(hit.genres);
      setGenreOn(hit.genres);
      setMetaGenres(hit.genres);
      setChars(withKept(hit.characters ?? []));
      return;
    }
    // TMDB → fetch genres, language, episodes, cast/characters.
    const isTv = hit.kind === "tv";
    setFormat(isTv ? "TV series" : "Film");
    setCat(isTv ? "Series" : "Movie");
    setLang(langName(hit.originalLanguage) ?? "");
    setWatchedIn("Original");
    setChars(kept);
    setLoadingDetails(true);
    try {
      const d = await tmdbDetails({ data: { externalId: hit.externalId } });
      if (d) {
        setGenres(d.genres);
        setGenreOn(d.genres);
        setMetaGenres(d.genres);
        setTotalEps(d.totalEpisodes);
        setRuntime(d.runtime ?? null);
        setLang(langName(d.originalLanguage) ?? "");
        if (d.backdropUrl) setBackdrop(d.backdropUrl);
        // Animated titles: TMDB lists voice actors — use AniList character art instead.
        const cast = d.animated ? await animatedCharacters(hit.title, d.characters) : d.characters;
        if (req === castReq.current) setChars(withKept(cast));
        if (d.genres.includes("Animation") && d.originalLanguage === "ja") {
          setCat("Anime");
          setFormat(isTv ? "Anime series" : "Anime film");
        } else if (d.genres.includes("Documentary")) {
          setCat("Documentary");
        }
      }
    } finally {
      if (req === castReq.current) setLoadingDetails(false);
    }
  }

  function startManual(e) {
    e.preventDefault();
    setManual(true);
    setSel(null);
    setSource("manual");
    setExternalId(null);
    setPoster(null);
    setBackdrop(null);
    setChars([]);
    setRuntime(null);
    setTitle(q.trim());
  }

  const episodic = isEpisodic(cat, format);

  // ---------- Bulk add ----------
  function addToBatch(hit: any) {
    if (batch.some((r) => r.externalId === hit.externalId)) {
      setBatch(batch.filter((r) => r.externalId !== hit.externalId));
      return;
    }
    const existing = inLibrary(hit.externalId, hit.title);
    if (existing) {
      toast.info(`“${existing.title}” is already in your library — skipped.`);
      return;
    }
    addHit(hit, null);
  }
  function addHit(hit: any, rating: number | null, status = "Completed") {
    const d = hitDefaults(hit);
    const key = hit.externalId;
    const row = {
      key,
      externalId: hit.externalId,
      source: hit.source,
      title: hit.title,
      year: hit.year,
      posterUrl: hit.posterUrl,
      backdropUrl: hit.backdropUrl,
      cat: d.cat,
      format: d.format,
      lang: d.lang,
      status,
      rating,
      genres: hit.genres ?? [],
      runtime: hit.duration ?? null,
      totalEps: hit.episodes ?? null,
    };
    setBatch((b) => (b.some((r) => r.key === key) ? b : [...b, row]));
    if (hit.source === "tmdb") {
      tmdbDetails({ data: { externalId: hit.externalId } }).then((det) => {
        if (!det) return;
        setBatch((b) =>
          b.map((r) => {
            if (r.key !== key) return r;
            const anime = det.genres.includes("Animation") && det.originalLanguage === "ja";
            return {
              ...r,
              genres: det.genres,
              runtime: det.runtime,
              totalEps: det.totalEpisodes,
              lang: langName(det.originalLanguage) ?? r.lang,
              backdropUrl: det.backdropUrl ?? r.backdropUrl,
              cat: anime ? "Anime" : det.genres.includes("Documentary") ? "Documentary" : r.cat,
              format: anime ? (hit.kind === "tv" ? "Anime series" : "Anime film") : r.format,
            };
          }),
        );
      });
    }
  }
  function addManualRow(e) {
    e?.preventDefault?.();
    setBatch((b) => [
      { key: "manual-" + Date.now(), externalId: null, source: "manual", title: q.trim(), year: null, posterUrl: null, backdropUrl: null, cat: "Movie", format: "Film", lang: "", status: "Completed", rating: null, genres: [], runtime: null, totalEps: null, manual: true },
      ...b,
    ]);
  }
  // ---------- Paste a list ----------
  const [pasteText, setPasteText] = useState("");
  const [pasteProgress, setPasteProgress] = useState<{ done: number; total: number } | null>(null);
  async function pasteAll() {
    const items = parsePasted(pasteText);
    if (!items.length) return toast.error("Paste at least one title — one per line.");
    setPasteProgress({ done: 0, total: items.length });
    let found = 0;
    const missed: string[] = [];
    const already: string[] = [];
    for (let i = 0; i < items.length; i += 3) {
      const chunk = items.slice(i, i + 3);
      const hits = await Promise.all(chunk.map((it) => bestMatch(it)));
      chunk.forEach((it, k) => {
        const hit = hits[k];
        if (hit && inLibrary(hit.externalId, hit.title)) {
          already.push(hit.title);
        } else if (hit) {
          found += 1;
          addHit(hit, it.rating, it.rating != null ? "Completed" : "Completed");
        } else {
          missed.push(it.title);
          setBatch((b) => [
            ...b,
            { key: "manual-" + Date.now() + "-" + i + "-" + k, externalId: null, source: "manual", title: it.title, year: it.year, posterUrl: null, backdropUrl: null, cat: "Movie", format: "Film", lang: "", status: "Completed", rating: it.rating, genres: [], runtime: null, totalEps: null, manual: true },
          ]);
        }
      });
      setPasteProgress({ done: Math.min(items.length, i + 3), total: items.length });
    }
    setPasteProgress(null);
    setPasteText("");
    if (already.length)
      toast.info(`Skipped ${already.length} already in your library: ${already.slice(0, 3).join(", ")}${already.length > 3 ? "…" : ""}`);
    if (missed.length)
      toast.info(`Matched ${found} of ${items.length}. Couldn't find: ${missed.slice(0, 3).join(", ")}${missed.length > 3 ? "…" : ""} — added as manual rows.`);
    else toast.success(`Matched all ${found} titles — check them, then Save all.`);
  }
  const updRow = (key, patch) => setBatch((b) => b.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  async function saveBatch() {
    const seen = new Set<string>();
    const skipped: string[] = [];
    const rows = batch.filter((r) => {
      if (!r.title.trim()) return false;
      const k = r.externalId || "t:" + r.title.trim().toLowerCase();
      if (seen.has(k) || inLibrary(r.externalId, r.title)) {
        skipped.push(r.title);
        return false;
      }
      seen.add(k);
      return true;
    });
    if (!rows.length)
      return toast.error(skipped.length ? "Everything in this batch is already in your library." : "Add a few titles from the search first.");
    try {
      await bulkSave.mutateAsync(
        rows.map((r) => ({
          title: r.title.trim(),
          source: r.source,
          external_id: r.externalId,
          poster_url: r.posterUrl,
          backdrop_url: r.backdropUrl,
          year: r.year,
          category: r.cat,
          format: r.format || null,
          original_language: r.lang || null,
          status: r.status,
          rating: r.rating,
          genres: r.genres,
          runtime_minutes: r.runtime,
          total_episodes: r.totalEps,
        })),
      );
      toast.success(
        `${rows.length} title${rows.length === 1 ? "" : "s"} added to your library` +
          (skipped.length ? ` · ${skipped.length} duplicate${skipped.length === 1 ? "" : "s"} skipped` : ""),
      );
      setBatch([]);
      navigate({ to: "/library" });
    } catch (err) {
      toast.error("Couldn't save: " + (err?.message ?? "unknown error"));
    }
  }

  async function onSave() {
    const t = title.trim();
    if (!t) return toast.error("Pick a title from the search, or add one manually.");
    const dup = inLibrary(externalId, t);
    if (dup && dup.id !== editId) {
      toast.info(`“${dup.title}” is already in your library — opening it so you can edit.`);
      navigate({ to: "/title", search: { id: dup.id } });
      return;
    }
    const num = (v: string) => (v.trim() === "" ? null : Math.max(0, parseInt(v, 10) || 0));
    const genreList = genreOn.filter((g) => genres.includes(g));
    const values: any = {
      title: t,
      source,
      external_id: externalId,
      poster_url: poster,
      backdrop_url: backdrop,
      year,
      category: cat,
      status,
      rating: status === "Plan to watch" ? null : rating,
      total_episodes: totalEps,
      runtime_minutes: runtime,
    };
    {
      const subOut = subsOpen ? Object.fromEntries(Object.entries(subs).filter(([, v]) => v != null)) : getSubs(existing ?? {});
      const fin = finished || (!editId && status === "Completed" ? today() : "");
      Object.assign(values, {
        format: format || null,
        original_language: lang || null,
        watched_in: watchedIn,
        platform: platform || null,
        season: episodic ? num(season) : null,
        episode: episodic ? num(episode) : null,
        started_at: started || null,
        finished_at: fin || null,
        genres: genreList.filter((g) => metaGenres.includes(g)),
        tags: genreList.filter((g) => !metaGenres.includes(g)),
        sub_ratings: subOut,
        liked_text: liked.trim() || null,
        disliked_text: disliked.trim() || null,
        liked_tags: likedTags,
        disliked_tags: dislikedTags,
        favourite_characters: favs.map((c) => ({
          name: c.name,
          image_url: c.image_url ?? null,
          source_id: c.source_id ?? null,
          love: c.love ?? null,
        })),
        spoiler_notes: spoiler.trim() || null,
      });
    }
    try {
      if (platform) localStorage.setItem(LAST_PLATFORM_KEY, platform);
    } catch {}
    try {
      const row = await save.mutateAsync({ id: editId, values });
      toast.success(editId ? "Entry updated" : `“${row.title}” added to your library`);
      navigate({ to: "/title", search: { id: row.id } });
    } catch (err) {
      toast.error(
        err?.code === "23505" ? "That title is already in your library." : "Couldn't save: " + (err?.message ?? "unknown error"),
      );
    }
  }

  const chip = (on: boolean, blue = false) => "chip" + (blue ? " b" : "") + (on ? " on" : "");
  const V = { root: "wv" };
  const selC = accentFor(title || "WATCHVERSE");

  return (
    <>
      <div
        className={"s-add " + V.root}
        style={{
          minHeight: "max(100vh, 1900px)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "stretch",
        }}
      >
        {" "}
        <div className="grain" aria-hidden="true"></div>{" "}
        <div className="sweep" aria-hidden="true"></div>{" "}
        <aside
          className="side"
          style={{
            flex: "1 1 220px",
            maxWidth: "260px",
            padding: "28px 18px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            background: "#12131A",
            borderRight: "1px solid rgba(248,249,250,.06)",
            position: "relative",
            zIndex: "2",
          }}
        >
          {" "}
          <span
            className="cz"
            style={{
              fontSize: "20px",
              fontWeight: "900",
              letterSpacing: ".08em",
              padding: "0 14px 24px",
            }}
          >
            WATCHVERSE
            <small className="wv-by">by <b>R. Phani Dhiren</b></small>
          </span>{" "}
          <Link to="/dashboard">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"></path>
            </svg>
            Dashboard
          </Link>{" "}
          <Link to="/library">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
              <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
              <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
            </svg>
            Library
          </Link>{" "}
          <Link className="on" to="/add" aria-current="page">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 8v8M8 12h8"></path>
            </svg>
            Add entry
          </Link>{" "}
          <Link to="/suggest">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
            </svg>
            Suggest Me
          </Link>{" "}
          <Link to="/hall">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M7 21h10M9 21v-3h6v3M8 4h8v7a4 4 0 0 1-8 0z"></path>
            </svg>
            Hall of Characters
          </Link>{" "}
          <Link to="/stats">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 20V10M10 20V4M16 20v-7M22 20H2"></path>
            </svg>
            Stats
          </Link>{" "}
          <Link to="/friends">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="9" cy="8" r="3.5"></circle>
              <circle cx="17" cy="9" r="2.5"></circle>
              <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 20c0-2.5 1.5-4.5 4-4.5"></path>
            </svg>
            Friends
          </Link>{" "}
          <Link to="/settings">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"></path>
            </svg>
            Settings
          </Link>{" "}
          <div
            style={{ height: "1px", background: "rgba(248,249,250,.08)", margin: "14px 0" }}
          ></div>{" "}
          <Link to="/admin">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="2"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"></path>
            </svg>
            Owner admin
          </Link>{" "}
        </aside>{" "}
        <main
          style={{
            flex: "999 1 560px",
            minWidth: "0",
            position: "relative",
            zIndex: "2",
            padding: "32px 40px 56px",
            display: "flex",
            flexDirection: "column",
            gap: "28px",
            maxWidth: "1200px",
          }}
        >
          <header
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px",
            }}
          >
            <div>
              <span className="lbl" style={{ color: "#E63946" }}>
                {editId ? "Edit entry" : "New entry"}
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                {editId ? "Update your entry" : mode === "bulk" ? "Log a whole batch" : "Log what you watched"}
              </h1>
            </div>
            <div
              style={{
                display: "flex",
                gap: "6px",
                padding: "5px",
                borderRadius: "14px",
                background: "#12131A",
              }}
            >
              <button className={chip(mode === "single")} onClick={() => setMode("single")} aria-pressed={String(mode === "single")}>
                Log one
              </button>
              {editId ? null : (
                <button className={chip(mode === "bulk")} onClick={() => setMode("bulk")} aria-pressed={String(mode === "bulk")}>
                  Bulk add{batch.length ? ` · ${batch.length}` : ""}
                </button>
              )}
            </div>
          </header>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            <section
              className="glass"
              style={{
                flex: "1 1 320px",
                maxWidth: "380px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {editId && !changing ? (
                <button type="button" className="btn btn-g" onClick={() => setChanging(true)} style={{ alignSelf: "stretch" }}>
                  ↺ Change title (search again)
                </button>
              ) : (
                <>
                  {editId ? (
                    <span style={{ fontSize: "13px", color: "#A8B2C1", lineHeight: "1.5" }}>
                      Pick the right title below. Your rating, status and notes stay; poster, details and cast update.{" "}
                      <a href="#" onClick={(ev) => { ev.preventDefault(); setChanging(false); setQ(""); }} style={{ color: "#8FB6FF" }}>
                        Cancel
                      </a>
                    </span>
                  ) : null}
                  {mode === "bulk" ? (
                    <div className="fl">
                      <span>Paste a list · one title per line</span>
                      <textarea
                        className="inp"
                        style={{ minHeight: "150px", padding: "12px 14px", lineHeight: "1.5", resize: "vertical" }}
                        placeholder={"Death Note - 9.5\nInterstellar 8.2\nAttack on Titan\nDune (2021) 7.9"}
                        value={pasteText}
                        onChange={(e) => setPasteText(e.target.value)}
                      ></textarea>
                      <span style={{ fontSize: "12px", color: "#A8B2C1", fontWeight: "400" }}>
                        Add a rating at the end of a line (e.g. “- 8.5”) and it's filled in for you.
                      </span>
                      <button
                        className={"btn btn-p" + (pasteProgress ? " wv-busy" : "")}
                        onClick={pasteAll}
                        disabled={!!pasteProgress}
                      >
                        {pasteProgress ? `Finding ${pasteProgress.done} / ${pasteProgress.total}…` : "Find all titles"}
                      </button>
                      <div style={{ height: "1px", background: "rgba(248,249,250,.08)", margin: "6px 0" }}></div>
                    </div>
                  ) : null}
                  <label className="fl">
                    Search a title
                    <input
                      className="inp"
                      placeholder="e.g. Death Note, Interstellar…"
                      value={q}
                      onChange={(e) => setQ(e.target.value)}
                      autoFocus
                    />
                  </label>
                  <span className="lbl" style={{ fontSize: "10px" }}>
                    {searching ? "Searching…" : "Results · TMDB + AniList"}
                  </span>
                  {tmdbNote ? (
                    <span style={{ fontSize: "12px", color: "#E9E2C6" }}>{tmdbNote}</span>
                  ) : null}
                  {mode === "bulk" ? (
                    <span style={{ fontSize: "12px", color: "#8FB6FF" }}>Tap results to add them to your batch →</span>
                  ) : null}
                  {results.map((r) => {
                    const on = mode === "bulk" ? batch.some((b) => b.externalId === r.externalId) : sel?.externalId === r.externalId;
                    return (
                      <button
                        key={r.externalId}
                        className={on ? "res on" : "res"}
                        onClick={() => (mode === "bulk" ? addToBatch(r) : pick(r))}
                        aria-pressed={String(on)}
                      >
                        <span
                          className="poster"
                          style={{
                            width: "46px",
                            flex: "none",
                            background: `linear-gradient(165deg, ${accentFor(r.title)}, #0A0A0F 80%)`,
                          }}
                        >
                          {r.posterUrl ? <img className="wv-img" src={r.posterUrl} alt="" loading="lazy" /> : null}
                        </span>
                        <span style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                          <b style={{ fontSize: "15px" }}>{r.title}</b>
                          <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                            {[
                              r.source === "anilist" ? r.format ?? "Anime" : r.kind === "tv" ? "Series" : "Movie",
                              r.year,
                              r.source === "anilist" && r.episodes ? `${r.episodes} eps` : null,
                              r.source === "anilist" ? "AniList" : "TMDB",
                              (() => {
                                const hit = inLibrary(r.externalId, r.title);
                                return hit ? (hit.id === editId ? "✓ This entry" : "✓ In your library") : null;
                              })(),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                  {!searching && dq.trim().length >= 2 && results.length === 0 ? (
                    <span style={{ fontSize: "13px", color: "#A8B2C1" }}>No matches found.</span>
                  ) : null}
                  <a href="#" onClick={mode === "bulk" ? addManualRow : startManual} style={{ fontSize: "13px", color: "#8FB6FF" }}>
                    Not found? Add manually
                  </a>
                </>
              )}
              {manual && mode !== "bulk" ? (
                <label className="fl">
                  Title
                  <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
                </label>
              ) : null}
              {mode === "bulk" ? null : (
              <div
                className="poster wv-addposter"
                style={{
                  width: "100%",
                  maxWidth: "220px",
                  alignSelf: "center",
                  marginTop: "8px",
                  background: `linear-gradient(165deg, ${selC}, #0A0A0F 80%)`,
                }}
              >
                {poster ? <img className="wv-img" src={poster} alt="" /> : null}
                <span className="ph">{loadingDetails ? "LOADING DETAILS…" : "POSTER · TMDB / ANILIST"}</span>
                <b className="bo" style={{ fontSize: "16px", fontWeight: "400" }}>
                  {(title || "PICK A TITLE").toUpperCase()}
                </b>
              </div>
              )}
            </section>
            {mode === "bulk" ? (
              <section style={{ flex: "999 1 460px", minWidth: "0", display: "flex", flexDirection: "column", gap: "16px" }}>
                <div className="glass" style={{ padding: "18px 22px", display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center", justifyContent: "space-between" }}>
                  <div>
                    <span className="lbl">Your batch · {batch.length}</span>
                    <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#A8B2C1" }}>
                      Set the rating, category, format and status for each — add details later from the title page.
                    </p>
                  </div>
                  <button className={"btn btn-p" + (bulkSave.isPending ? " wv-busy" : "")} onClick={saveBatch} disabled={!batch.length || bulkSave.isPending}>
                    {bulkSave.isPending ? "Saving…" : `Save all${batch.length ? ` (${batch.length})` : ""}`}
                  </button>
                </div>
                {batch.length === 0 ? (
                  <div className="wv-empty">
                    <b className="cz" style={{ fontSize: "20px", color: "#F8F9FA" }}>Build your batch</b>
                    <span>Search on the left and tap results to add them here. Perfect for logging everything you've watched in one go.</span>
                  </div>
                ) : null}
                {batch.map((r) => (
                  <div key={r.key} className="glass st" style={{ padding: "14px", display: "flex", gap: "14px", alignItems: "flex-start" }}>
                    <span className="poster" style={{ width: "64px", flex: "none", background: `linear-gradient(165deg, ${accentFor(r.title || "x")}, #0A0A0F 80%)` }}>
                      {r.posterUrl ? <img className="wv-img" src={r.posterUrl} alt="" loading="lazy" /> : null}
                    </span>
                    <div style={{ flex: "1", minWidth: "0", display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                        {r.manual ? (
                          <input className="inp" style={{ minHeight: "40px" }} placeholder="Title" value={r.title} onChange={(e) => updRow(r.key, { title: e.target.value })} />
                        ) : (
                          <b style={{ fontSize: "16px", flex: "1", minWidth: "0" }}>
                            {r.title}
                            <span style={{ fontWeight: "400", fontSize: "12px", color: "#A8B2C1" }}>
                              {r.year ? ` · ${r.year}` : ""}
                              {r.totalEps ? ` · ${r.totalEps} eps` : ""}
                            </span>
                          </b>
                        )}
                        <button className="chip" aria-label={`Remove ${r.title}`} onClick={() => setBatch(batch.filter((x) => x.key !== r.key))}>
                          ✕
                        </button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "8px" }}>
                        <select className="inp" style={{ minHeight: "40px" }} aria-label="Category" value={r.cat} onChange={(e) => updRow(r.key, { cat: e.target.value })}>
                          {CATEGORIES.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                        <select className="inp" style={{ minHeight: "40px" }} aria-label="Format" value={r.format} onChange={(e) => updRow(r.key, { format: e.target.value })}>
                          {[...new Set([...(r.format ? [r.format] : []), ...FORMATS])].map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                        <select className="inp" style={{ minHeight: "40px" }} aria-label="Status" value={r.status} onChange={(e) => updRow(r.key, { status: e.target.value })}>
                          {STATUSES.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <RatingSlider compact value={r.rating} onChange={(v) => updRow(r.key, { rating: v })} label={`Rating for ${r.title}`} />
                    </div>
                  </div>
                ))}
              </section>
            ) : (
            <section
              style={{
                flex: "999 1 460px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              {/* ---------- ESSENTIALS ---------- */}
              <div className="glass" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
                <div className="fl">
                  Status
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {STATUSES.map((c) => (
                      <button key={c} className={chip(status === c, true)} onClick={() => setStatus(c)} aria-pressed={String(status === c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                {status === "Plan to watch" ? (
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                    No rating needed yet — save it and rate it when you've watched it.
                  </span>
                ) : (
                  <div className="fl">
                    {status === "Watching" || status === "On hold" ? "Rating so far · optional" : status === "Dropped" ? "Rating · optional" : "Your rating"}
                    <RatingSlider value={rating} onChange={setRating} />
                  </div>
                )}
                {episodic && (status === "Watching" || status === "Rewatching" || status === "On hold" || status === "Dropped") ? (
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end" }}>
                    <label className="fl" style={{ width: "110px" }}>
                      Season
                      <input className="inp" type="number" min="0" value={season} onChange={(e) => setSeason(e.target.value)} />
                    </label>
                    <label className="fl" style={{ width: "150px" }}>
                      {status === "Dropped" ? "Dropped at episode" : "Episode"}
                      {totalEps ? ` (of ${totalEps})` : ""}
                      <input className="inp" type="number" min="0" value={episode} onChange={(e) => setEpisode(e.target.value)} />
                    </label>
                    <button className="btn btn-g" onClick={() => setEpisode(String((parseInt(episode, 10) || 0) + 1))}>
                      +1 episode
                    </button>
                  </div>
                ) : null}
                {/* Auto-filled details, shown as one line */}
                {manual && source === "manual" ? (
                  <div className="fl">
                    Category
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {CATEGORIES.map((c) => (
                        <button key={c} className={chip(cat === c)} onClick={() => setCat(c)} aria-pressed={String(cat === c)}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : title ? (
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                    <span style={{ color: "#8FD18F" }}>✓ </span>
                    {[cat, format, lang, watchedIn, totalEps ? `${totalEps} eps` : null, runtime ? `${runtime} min` : null, ...genreOn.slice(0, 3)]
                      .filter(Boolean)
                      .join(" · ")}{" "}
                    ·{" "}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setOpenMore(true);
                      }}
                    >
                      edit
                    </a>
                  </span>
                ) : null}
              </div>

              {/* ---------- YOUR TAKE ---------- */}
              {status === "Plan to watch" ? null : (
                <div className="glass" style={{ padding: openTake ? "22px 24px" : "0", display: "flex", flexDirection: "column", gap: "16px" }}>
                  <button
                    type="button"
                    className="wv-fold"
                    onClick={() => setOpenTake(!openTake)}
                    aria-expanded={openTake}
                    style={openTake ? { padding: "0" } : undefined}
                  >
                    <span>{openTake ? "−" : "＋"} Your take</span>
                    <em>
                      {likedTags.length + dislikedTags.length
                        ? `${likedTags.length} 👍 · ${dislikedTags.length} 👎`
                        : status === "Dropped"
                          ? "what put you off?"
                          : "tap what you loved"}
                    </em>
                  </button>
                  {openTake ? (
                    <>
                      <div className="fl">
                        <span style={{ color: "#8FB6FF" }}>Loved</span>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {LIKE_TAGS.map((t) => {
                            const on = likedTags.includes(t);
                            return (
                              <button key={t} type="button" className={chip(on, true)} aria-pressed={String(on)} onClick={() => setLikedTags(on ? likedTags.filter((x) => x !== t) : [...likedTags, t])}>
                                {t}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div className="fl">
                        <span style={{ color: "#FF9AA2" }}>Didn't love</span>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {DISLIKE_TAGS.map((t) => {
                            const on = dislikedTags.includes(t);
                            return (
                              <button key={t} type="button" className={chip(on)} aria-pressed={String(on)} onClick={() => setDislikedTags(on ? dislikedTags.filter((x) => x !== t) : [...dislikedTags, t])}>
                                {t}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px" }}>
                        <label className="fl">
                          <span style={{ color: "#8FB6FF" }}>Anything else you liked? · optional</span>
                          <textarea className="inp" value={liked} onChange={(e) => setLiked(e.target.value)} placeholder="A scene, a character, an idea…"></textarea>
                        </label>
                        <label className="fl">
                          <span style={{ color: "#FF9AA2" }}>Anything that didn't land? · optional</span>
                          <textarea className="inp" value={disliked} onChange={(e) => setDisliked(e.target.value)} placeholder="Pacing, ending…"></textarea>
                        </label>
                      </div>
                    </>
                  ) : null}
                </div>
              )}

              {/* ---------- MORE DETAILS ---------- */}
              <div className="glass" style={{ padding: openMore ? "22px 24px" : "0", display: "flex", flexDirection: "column", gap: "18px" }}>
                <button type="button" className="wv-fold" onClick={() => setOpenMore(!openMore)} aria-expanded={openMore} style={openMore ? { padding: "0" } : undefined}>
                  <span>{openMore ? "−" : "＋"} More details</span>
                  <em>
                    {[favs.length ? `${favs.length} favourite${favs.length === 1 ? "" : "s"}` : "characters", "sub-ratings", "dates", "platform", "notes"].join(" · ")}
                  </em>
                </button>
                {openMore ? (
                  <>
                    {/* Characters */}
                    <div className="fl">
                      Favourite characters
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {chars.length === 0 ? (
                          <span style={{ fontSize: "13px", color: "#A8B2C1", fontWeight: "400" }}>
                            {loadingDetails ? "Loading the cast…" : "Pick a title from the search to see its characters."}
                          </span>
                        ) : null}
                        {chars.map((c) => {
                          const on = favs.some((f) => f.name === c.name);
                          return (
                            <button
                              key={c.source_id ?? c.name}
                              className={chip(on)}
                              aria-pressed={String(on)}
                              onClick={() => setFavs(on ? favs.filter((f) => f.name !== c.name) : [...favs, { ...c, love: c.love ?? rating ?? 8 }])}
                            >
                              {on ? "★ " : ""}
                              {c.name}
                            </button>
                          );
                        })}
                      </div>
                      {favs.map((c) => (
                        <div key={c.name} style={{ display: "flex", flexDirection: "column", gap: "4px", fontWeight: "400" }}>
                          <span className="lbl" style={{ fontSize: "10px" }}>
                            How much do you love {c.name}?
                          </span>
                          <RatingSlider
                            compact
                            value={c.love ?? null}
                            label={`Character love for ${c.name}`}
                            onChange={(v) => setFavs(favs.map((x) => (x.name === c.name ? { ...x, love: v } : x)))}
                          />
                        </div>
                      ))}
                    </div>
                    {/* Sub-ratings */}
                    {status === "Plan to watch" ? null : subsOpen ? (
                      <div className="fl">
                        Sub-ratings · start at your overall score
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px 28px", fontWeight: "400" }}>
                          {SUB_KEYS.map((k) => {
                            const v = subs[k];
                            return (
                              <label key={k} className="fl">
                                <span style={{ display: "flex", justifyContent: "space-between" }}>
                                  {subLabel(k, cat)}
                                  <span className="bo" style={{ color: "#D4AF37" }}>
                                    {v == null ? "—" : Number(v).toFixed(1)}
                                  </span>
                                </span>
                                <input className="rng" type="range" min="0" max="10" step="0.1" value={v ?? rating ?? 5} onChange={(e) => setSubs({ ...subs, [k]: Number(e.target.value) })} />
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-g"
                        style={{ alignSelf: "flex-start" }}
                        onClick={() => {
                          const base = rating ?? 7;
                          setSubs(Object.fromEntries(SUB_KEYS.map((k) => [k, subs[k] ?? base])));
                          setSubsOpen(true);
                        }}
                      >
                        Rate in detail (story, characters, music…)
                      </button>
                    )}
                    {/* Details */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
                      <label className="fl">
                        Category
                        <select className="inp" value={cat} onChange={(e) => setCat(e.target.value)}>
                          {CATEGORIES.map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      </label>
                      <label className="fl">
                        Type / format
                        <select className="inp" value={format} onChange={(e) => setFormat(e.target.value)}>
                          <option value="">—</option>
                          {[...new Set([...(format ? [format] : []), ...FORMATS])].map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      </label>
                      <label className="fl">
                        Original language
                        <select className="inp" value={lang} onChange={(e) => setLang(e.target.value)}>
                          <option value="">—</option>
                          {[...new Set([...(lang ? [lang] : []), ...LANGS])].map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      </label>
                      <label className="fl">
                        Platform
                        <select className="inp" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                          <option value="">—</option>
                          {[...new Set([...(platform ? [platform] : []), ...PLATFORMS])].map((o) => (
                            <option key={o}>{o}</option>
                          ))}
                        </select>
                      </label>
                      <div className="fl">
                        Watched in
                        <div style={{ display: "flex", gap: "8px" }}>
                          {["Sub", "Dub", "Original"].map((w) => (
                            <button key={w} className={chip(watchedIn === w, true)} aria-pressed={String(watchedIn === w)} onClick={() => setWatchedIn(watchedIn === w ? null : w)}>
                              {w}
                            </button>
                          ))}
                        </div>
                      </div>
                      {episodic && !(status === "Watching" || status === "Rewatching" || status === "On hold" || status === "Dropped") ? (
                        <label className="fl">
                          Seasons watched
                          <input className="inp" type="number" min="0" value={season} onChange={(e) => setSeason(e.target.value)} />
                        </label>
                      ) : null}
                      <label className="fl">
                        Started
                        <input className="inp" type="date" value={started} onChange={(e) => setStarted(e.target.value)} />
                      </label>
                      <label className="fl">
                        Finished
                        <input className="inp" type="date" value={finished} onChange={(e) => setFinished(e.target.value)} />
                      </label>
                    </div>
                    <div className="fl">
                      Genres & tags
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {genres.map((g) => {
                          const on = genreOn.includes(g);
                          return (
                            <button key={g} className={chip(on)} aria-pressed={String(on)} onClick={() => setGenreOn(on ? genreOn.filter((x) => x !== g) : [...genreOn, g])}>
                              {g}
                            </button>
                          );
                        })}
                        {tagInput == null ? (
                          <button className="chip" onClick={() => setTagInput("")}>
                            ＋ Add tag
                          </button>
                        ) : (
                          <input
                            className="inp"
                            style={{ width: "180px", minHeight: "40px" }}
                            autoFocus
                            placeholder="New tag, then Enter"
                            value={tagInput}
                            onChange={(e) => setTagInput(e.target.value)}
                            onBlur={() => setTagInput(null)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                const t = tagInput.trim();
                                if (t && !genres.includes(t)) {
                                  setGenres([...genres, t]);
                                  setGenreOn([...genreOn, t]);
                                }
                                setTagInput(null);
                              }
                              if (e.key === "Escape") setTagInput(null);
                            }}
                          />
                        )}
                      </div>
                    </div>
                    <label className="fl">
                      Spoiler notes · blurred until clicked
                      <textarea
                        className={"inp" + (spoiler && !spoilFocus ? " spoil" : "")}
                        aria-label="Spoiler notes"
                        value={spoiler}
                        onFocus={() => setSpoilFocus(true)}
                        onBlur={() => setSpoilFocus(false)}
                        onChange={(e) => setSpoiler(e.target.value)}
                        placeholder="Only you can see these"
                      ></textarea>
                    </label>
                  </>
                ) : null}
              </div>

              {/* ---------- STICKY SAVE ---------- */}
              <div className="wv-savebar">
                {editId ? (
                  <Link to="/title" search={{ id: editId }} className="btn btn-g">
                    Cancel
                  </Link>
                ) : (
                  <Link to="/dashboard" className="btn btn-g">
                    Cancel
                  </Link>
                )}
                <button className={"btn btn-p" + (save.isPending ? " wv-busy" : "")} onClick={onSave} disabled={save.isPending}>
                  {save.isPending ? "Saving…" : editId ? "Save changes" : status === "Plan to watch" ? "Add to Plan to watch" : "Save entry"}
                </button>
              </div>
            </section>

            )}
          </div>
        </main>{" "}
      </div>
    </>
  );
}
