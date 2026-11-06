// @ts-nocheck
/* Generated from the WATCHVERSE design file — wired to real data. */
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { cssStr } from "./dc";
import "./add.css";
import { searchAniList, langName, LANG_NAMES } from "@/lib/anilist";
import { tmdbSearch, tmdbDetails } from "@/lib/media.functions";
import {
  useEntry,
  useSaveEntry,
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

const emptySubs = () => Object.fromEntries(SUB_KEYS.map((k) => [k, null]));

export default function AddEntryScreen() {
  const navigate = useNavigate();
  const { id: editId } = useSearch({ strict: false }) as { id?: string };
  const { data: existing } = useEntry(editId);
  const save = useSaveEntry();

  const [mode, setMode] = useState<"quick" | "full">("full");
  const [q, setQ] = useState("");
  const dq = useDebounced(q, 350);
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [tmdbNote, setTmdbNote] = useState<string | null>(null);
  const [sel, setSel] = useState<any | null>(null);
  const [manual, setManual] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [chars, setChars] = useState<any[]>([]);

  // form fields
  const [title, setTitle] = useState("");
  const [year, setYear] = useState<number | null>(null);
  const [poster, setPoster] = useState<string | null>(null);
  const [backdrop, setBackdrop] = useState<string | null>(null);
  const [source, setSource] = useState<"tmdb" | "anilist" | "manual">("manual");
  const [externalId, setExternalId] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [half, setHalf] = useState(false);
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
    if (e.rating != null) {
      const r = Number(e.rating);
      setStars(Math.floor(r));
      setHalf(r % 1 !== 0);
    }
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
    setSubs({ ...emptySubs(), ...getSubs(e) });
    setLiked(e.liked_text ?? "");
    setDisliked(e.disliked_text ?? "");
    setFavs(getChars(e));
    setChars(getChars(e));
    setSpoiler(e.spoiler_notes ?? "");
    setManual(true);
    setSel({ title: e.title, posterUrl: e.poster_url, meta: "Editing your entry" });
  }, [existing]);

  // Search AniList (browser) + TMDB (server) together.
  useEffect(() => {
    if (editId) return;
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
  }, [dq, editId]);

  async function pick(hit: any) {
    setSel(hit);
    setManual(false);
    setTitle(hit.title);
    setYear(hit.year);
    setPoster(hit.posterUrl);
    setBackdrop(hit.backdropUrl);
    setSource(hit.source);
    setExternalId(hit.externalId);
    setFavs([]);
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
      setChars(hit.characters);
      return;
    }
    // TMDB → fetch genres, language, episodes, cast/characters.
    const isTv = hit.kind === "tv";
    setFormat(isTv ? "TV series" : "Film");
    setCat(isTv ? "Series" : "Movie");
    setLang(langName(hit.originalLanguage) ?? "");
    setWatchedIn("Original");
    setChars([]);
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
        setChars(d.characters);
        if (d.genres.includes("Animation") && d.originalLanguage === "ja") {
          setCat("Anime");
          setFormat(isTv ? "Anime series" : "Anime film");
        } else if (d.genres.includes("Documentary")) {
          setCat("Documentary");
        }
      }
    } finally {
      setLoadingDetails(false);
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

  const rating = stars === 0 ? null : Math.min(10, stars + (half && stars < 10 ? 0.5 : 0));
  const score = rating == null ? "—" : String(rating);

  async function onSave() {
    const t = title.trim();
    if (!t) return toast.error("Pick a title from the search, or add one manually.");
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
      rating,
      total_episodes: totalEps,
      runtime_minutes: runtime,
    };
    if (mode === "full") {
      const subOut = Object.fromEntries(Object.entries(subs).filter(([, v]) => v != null));
      Object.assign(values, {
        format: format || null,
        original_language: lang || null,
        watched_in: watchedIn,
        platform: platform || null,
        season: num(season),
        episode: num(episode),
        started_at: started || null,
        finished_at: finished || null,
        genres: genreList.filter((g) => metaGenres.includes(g)),
        tags: genreList.filter((g) => !metaGenres.includes(g)),
        sub_ratings: subOut,
        liked_text: liked.trim() || null,
        disliked_text: disliked.trim() || null,
        favourite_characters: favs.map((c) => ({ name: c.name, image_url: c.image_url ?? null, source_id: c.source_id ?? null })),
        spoiler_notes: spoiler.trim() || null,
      });
    } else if (!editId) {
      Object.assign(values, {
        format: format || null,
        original_language: lang || null,
        genres: genreList.filter((g) => metaGenres.includes(g)),
      });
    }
    try {
      const row = await save.mutateAsync({ id: editId, values });
      toast.success(editId ? "Entry updated" : `“${row.title}” added to your library`);
      navigate({ to: "/title", search: { id: row.id } });
    } catch (err) {
      toast.error("Couldn't save: " + (err?.message ?? "unknown error"));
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
                {editId ? "Update your entry" : "Log what you watched"}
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
              <button className={chip(mode === "quick")} onClick={() => setMode("quick")} aria-pressed={String(mode === "quick")}>
                Quick add
              </button>
              <button className={chip(mode === "full")} onClick={() => setMode("full")} aria-pressed={String(mode === "full")}>
                Full entry
              </button>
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
              {editId ? null : (
                <>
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
                  {results.map((r) => {
                    const on = sel?.externalId === r.externalId;
                    return (
                      <button key={r.externalId} className={on ? "res on" : "res"} onClick={() => pick(r)} aria-pressed={String(on)}>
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
                  <a href="#" onClick={startManual} style={{ fontSize: "13px", color: "#8FB6FF" }}>
                    Not found? Add manually
                  </a>
                </>
              )}
              {manual ? (
                <label className="fl">
                  Title
                  <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
                </label>
              ) : null}
              <div
                className="poster"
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
            </section>
            <section
              style={{
                flex: "999 1 460px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
              }}
            >
              <div className="glass" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}>
                <span className="lbl">Your rating</span>
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px" }}>
                  {Array.from({ length: 10 }, (_, k) => {
                    const n = k + 1;
                    const on = n <= stars;
                    return (
                      <button
                        key={n}
                        className="star"
                        onClick={() => setStars(stars === n && !half ? 0 : n)}
                        aria-label={"Rate " + n + " out of 10"}
                      >
                        <svg width="32" height="32" viewBox="0 0 24 24" className={on ? "lit" : ""} aria-hidden="true">
                          <path
                            d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21.2l1.6-7L2 9.5l7.1-.6z"
                            fill={on ? "#D4AF37" : "#2A2D3A"}
                          ></path>
                        </svg>
                      </button>
                    );
                  })}
                  <button
                    className={chip(half)}
                    onClick={() => setHalf(!half)}
                    aria-pressed={String(half)}
                    style={{ marginLeft: "10px" }}
                    disabled={stars >= 10}
                  >
                    + ½
                  </button>
                  <span className="bo" style={{ fontSize: "34px", color: "#D4AF37", marginLeft: "16px" }}>
                    {score}
                  </span>
                  <span className="bo" style={{ fontSize: "16px", color: "#A8B2C1" }}>
                    /10
                  </span>
                </div>
              </div>
              <div
                className="glass"
                style={{
                  padding: "24px",
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "20px",
                }}
              >
                <div className="fl" style={{ gridColumn: "1 / -1" }}>
                  Category
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {CATEGORIES.map((c) => (
                      <button key={c} className={chip(cat === c)} onClick={() => setCat(c)} aria-pressed={String(cat === c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="fl" style={{ gridColumn: "1 / -1" }}>
                  Status
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {STATUSES.map((c) => (
                      <button key={c} className={chip(status === c, true)} onClick={() => setStatus(c)} aria-pressed={String(status === c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
                {mode === "full" ? (
                  <>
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
                    <div className="fl">
                      Watched in
                      <div style={{ display: "flex", gap: "8px" }}>
                        {["Sub", "Dub", "Original"].map((w) => (
                          <button
                            key={w}
                            className={chip(watchedIn === w, true)}
                            aria-pressed={String(watchedIn === w)}
                            onClick={() => setWatchedIn(watchedIn === w ? null : w)}
                          >
                            {w}
                          </button>
                        ))}
                      </div>
                    </div>
                    <label className="fl">
                      Platform
                      <select className="inp" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                        <option value="">—</option>
                        {[...new Set([...(platform ? [platform] : []), ...PLATFORMS])].map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    </label>
                    <label className="fl">
                      Season
                      <input className="inp" type="number" min="0" value={season} onChange={(e) => setSeason(e.target.value)} />
                    </label>
                    <label className="fl">
                      Episode{totalEps ? ` (of ${totalEps})` : ""}
                      <input className="inp" type="number" min="0" value={episode} onChange={(e) => setEpisode(e.target.value)} />
                    </label>
                    <label className="fl">
                      Started
                      <input className="inp" type="date" value={started} onChange={(e) => setStarted(e.target.value)} />
                    </label>
                    <label className="fl">
                      Finished
                      <input className="inp" type="date" value={finished} onChange={(e) => setFinished(e.target.value)} />
                    </label>
                    <div className="fl" style={{ gridColumn: "1 / -1" }}>
                      Genres & tags
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        {genres.map((g) => {
                          const on = genreOn.includes(g);
                          return (
                            <button
                              key={g}
                              className={chip(on)}
                              aria-pressed={String(on)}
                              onClick={() => setGenreOn(on ? genreOn.filter((x) => x !== g) : [...genreOn, g])}
                            >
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
                  </>
                ) : null}
              </div>
              {mode === "full" ? (
                <>
                  <div className="glass" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}>
                    <span className="lbl">Sub-ratings · optional</span>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "14px 28px" }}>
                      {SUB_KEYS.map((k) => {
                        const v = subs[k];
                        return (
                          <label key={k} className="fl">
                            <span style={{ display: "flex", justifyContent: "space-between" }}>
                              {subLabel(k, cat)}
                              <span className="bo" style={{ color: v == null ? "#A8B2C1" : "#D4AF37" }}>
                                {v == null ? "—" : v}
                              </span>
                            </span>
                            <input
                              className="rng"
                              type="range"
                              min="0"
                              max="10"
                              step="0.5"
                              value={v ?? 5}
                              style={{ opacity: v == null ? 0.45 : 1 }}
                              onChange={(e) => setSubs({ ...subs, [k]: Number(e.target.value) })}
                            />
                          </label>
                        );
                      })}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "20px" }}>
                    <label className="fl glass" style={{ padding: "20px" }}>
                      <span style={{ color: "#8FB6FF" }}>What I liked</span>
                      <textarea className="inp" value={liked} onChange={(e) => setLiked(e.target.value)} placeholder="The moments, characters or ideas that stuck with you"></textarea>
                    </label>
                    <label className="fl glass" style={{ padding: "20px" }}>
                      <span style={{ color: "#FF9AA2" }}>What I didn't like</span>
                      <textarea className="inp" value={disliked} onChange={(e) => setDisliked(e.target.value)} placeholder="Pacing, ending, anything that didn't land"></textarea>
                    </label>
                  </div>
                  <div className="glass" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                    <span className="lbl">Favourite character · from the cast list</span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {chars.length === 0 ? (
                        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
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
                            onClick={() => setFavs(on ? favs.filter((f) => f.name !== c.name) : [...favs, c])}
                          >
                            {on ? "★ " : ""}
                            {c.name}
                          </button>
                        );
                      })}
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
                  </div>
                </>
              ) : null}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", flexWrap: "wrap" }}>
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
                  {save.isPending ? "Saving…" : editId ? "Save changes" : "Save entry"}
                </button>
              </div>
            </section>
          </div>
        </main>{" "}
      </div>
    </>
  );
}
