// @ts-nocheck
/* Generated from the WATCHVERSE design file — wired to the real recommender. */
import { Fragment, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cssStr } from "./dc";
import "./suggest.css";
import { supabase } from "@/integrations/supabase/client";
import { useSession } from "@/lib/session";
import { useEntries, accentFor, getChars } from "@/lib/entries";
import { useFriends, useFriendEntries, titleKey, FriendRequestBadge } from "@/lib/social";
import { tmdbRecommendations, tmdbSearch, discoverTitles, fillMissingDetails, aiSuggest, aiExplain } from "@/lib/media.functions";
import { aniListRecommendations, searchAniList, langName, discoverAniList, ANILIST_ONLY_GENRES } from "@/lib/anilist";
import { useWatchProviders, WhereToWatch } from "@/components/WhereToWatch";
import SuggestDetail from "@/components/SuggestDetail";
import { MY_APPS, onMyApps } from "@/lib/ottPrices";
import { usePrefs } from "@/lib/prefs";
import { MATURE_GENRES, MATURE_SOURCES, isMatureGenre } from "@/lib/mature";
import { buildProfile, pickSeeds, rankSuggestions, rankDiscover, canonGenres, topGenresFor, MOODS } from "@/lib/suggest";
import { RatingSlider } from "@/components/RatingSlider";

const CATS = ["Any", "Anime", "Series", "Movie"];
const MOOD_OPTS = ["Any", ...Object.keys(MOODS)];
const LENGTHS = ["Any", "Movie", "Short series", "Long series"];
const GENRES = ["Action", "Adventure", "Comedy", "Crime", "Drama", "Fantasy", "Horror", "Mystery", "Psychological", "Romance", "Sci-Fi", "Thriller", "Supernatural", "Slice of Life", "Sports", "Mecha", "Ecchi"];
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function useFeedback() {
  const { user } = useSession();
  return useQuery({
    queryKey: ["suggest-feedback", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.from("suggestion_feedback").select("*").eq("user_id", user.id);
      if (error) throw error;
      return data ?? [];
    },
  });
}

export default function SuggestScreen() {
  const qc = useQueryClient();
  const { user } = useSession();
  const { data: mine = [], isLoading: loadingMine } = useEntries();
  const { data: feedback = [] } = useFeedback();
  const { data: rows = [] } = useFriends();
  const friends = rows.filter((r) => r.status === "accepted");
  const { data: friendEntries = [] } = useFriendEntries(friends);

  const [f, setF] = useState({ cat: "Any", lang: "Any", genre: "Any", mood: "Any", length: "Any" });
  const [forWho, setForWho] = useState("me");
  const [text, setText] = useState("");
  const [searchMode, setSearchMode] = useState("like"); // like | franchise
  const navTo = useNavigate();
  const [anchor, setAnchor] = useState(null); // { entry, label }
  const [shuffle, setShuffle] = useState(0);
  const [seenOpen, setSeenOpen] = useState(null);
  const [seenRating, setSeenRating] = useState(8);
  const [hidden, setHidden] = useState(new Set());
  const [ai, setAi] = useState(null); // AI picks: { q, understood, hits }

  const friend = friends.find((x) => x.otherId === forWho);
  const theirs = friend ? friendEntries.filter((e) => e.user_id === friend.otherId) : [];
  const profile = useMemo(() => buildProfile(friend ? [...mine, ...theirs] : mine), [mine, theirs, friend]);

  const seeds = useMemo(() => {
    if (anchor) return [{ entry: anchor.entry, weight: 1.2 }];
    const ms = pickSeeds(mine, f.cat);
    if (!friend) return ms;
    const ts = pickSeeds(theirs, f.cat).map((s) => ({ ...s, owner: friend.name.split(" ")[0] }));
    return [...ms.slice(0, 8), ...ts.slice(0, 8)];
  }, [mine, theirs, friend, f.cat, anchor]);

  const seedIds = seeds.map((s) => s.entry.external_id).filter(Boolean);
  const recs = useQuery({
    queryKey: ["recs", seedIds.join(",")],
    enabled: seedIds.length > 0,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const tm = seedIds.filter((id) => /^(movie|tv):/.test(id));
      const ani = seedIds.filter((id) => id.startsWith("anilist:")).map((id) => Number(id.slice(8)));
      const [a, b] = await Promise.allSettled([
        tm.length ? tmdbRecommendations({ data: { ids: tm } }) : Promise.resolve({ ok: true, bySeed: {} }),
        ani.length ? aniListRecommendations(ani) : Promise.resolve({}),
      ]);
      return {
        ...(a.status === "fulfilled" ? a.value.bySeed : {}),
        ...(b.status === "fulfilled" ? b.value : {}),
      };
    },
  });

  const exclude = useMemo(() => {
    const s = new Set();
    for (const e of [...mine, ...theirs]) {
      if (e.external_id) s.add(e.external_id);
      s.add(titleKey({ external_id: null, title: e.title }));
    }
    for (const fb of feedback) s.add(fb.external_id);
    for (const h of hidden) s.add(h);
    return s;
  }, [mine, theirs, feedback, hidden]);

  const rejectedGenres = useMemo(() => {
    const m = new Map();
    for (const fb of feedback) for (const g of canonGenres(fb.genres)) m.set(g, (m.get(g) ?? 0) + 1);
    return m;
  }, [feedback]);

  const picks = useMemo(() => {
    if (!recs.data) return [];
    const all = rankSuggestions({ bySeed: recs.data, seeds, profile, exclude, rejectedGenres, filters: f, limit: 36 });
    if (!shuffle) return all.slice(0, 12);
    // Shuffle within the top 36 for variety, keeping a bias to the best.
    const rnd = (i) => {
      const x = Math.sin(i * 9301 + shuffle * 49297) * 233280;
      return x - Math.floor(x);
    };
    return [...all].map((s, i) => ({ s, k: i / all.length + rnd(i) })).sort((a, b) => a.k - b.k).slice(0, 12).map((x) => x.s);
  }, [recs.data, seeds, profile, exclude, rejectedGenres, f, shuffle]);

  // When your library can't seed enough picks for these filters, fill up with top-rated titles
  // (TMDB/AniList scores + IMDb ratings), still ranked against your taste.
  const needDiscover = !loadingMine && !anchor && !!recs && !recs.isLoading && picks.length < 6;
  const disc = useQuery({
    queryKey: ["discover", f],
    enabled: needDiscover,
    staleTime: 1000 * 60 * 30,
    queryFn: async () => {
      const moodGenres = f.mood !== "Any" ? MOODS[f.mood] ?? [] : [];
      const src = MATURE_SOURCES[f.genre];
      const aniOnly = ANILIST_ONLY_GENRES.includes(f.genre) || (src ? !src.tmdb : false);
      const wantAni = (src ? src.ani : true) && (f.cat === "Any" || f.cat === "Anime") && (f.lang === "Any" || f.lang === "Japanese");
      const [a, b] = await Promise.allSettled([
        aniOnly ? Promise.resolve({ ok: true, hits: [] }) : discoverTitles({ data: { cat: f.cat, lang: f.lang, genre: f.genre, moodGenres, length: f.length } }),
        wantAni ? discoverAniList({ genre: f.genre, moodGenres, length: f.length }) : Promise.resolve([]),
      ]);
      return [...(a.status === "fulfilled" ? a.value.hits : []), ...(b.status === "fulfilled" ? b.value : [])];
    },
  });
  const extra = useMemo(() => {
    if (!needDiscover || !disc.data) return [];
    const ex = new Set([...exclude, ...picks.map((p) => p.externalId)]);
    return rankDiscover({ hits: disc.data, profile, exclude: ex, rejectedGenres, filters: f, limit: 12 - picks.length }).map((x) => ({ ...x, discovered: true }));
  }, [needDiscover, disc.data, exclude, picks, profile, rejectedGenres, f]);
  const shown = useMemo(() => [...picks, ...extra], [picks, extra]);

  const missingPosters = mine.filter((e) => !e.poster_url && e.source !== "anilist").length;
  const [filling, setFilling] = useState(false);
  async function onFill() {
    setFilling(true);
    try {
      const r = await fillMissingDetails();
      qc.invalidateQueries({ queryKey: ["entries"] });
      if (!r.ok) toast.error("Couldn't look up posters right now.");
      else toast.success(`Filled ${r.filled.length}` + (r.notFound.length ? ` · couldn't match: ${r.notFound.slice(0, 4).join(", ")}${r.notFound.length > 4 ? "…" : ""}` : ""), { duration: 9000 });
    } catch (e) {
      toast.error("Couldn't fill details: " + (e?.message ?? "try again"));
    } finally {
      setFilling(false);
    }
  }

  const watch = useWatchProviders(
    useMemo(() => (ai ? ai.hits : shown).map((p) => ({ externalId: p.externalId, title: p.title, year: p.year, kind: p.kind === "anime" ? (p.format ?? "tv") : p.kind })), [shown, ai]),
  );

  // "My apps": put titles on the services you pay for first (or show only those).
  const { prefs, save: savePrefs } = usePrefs();
  function pickGenre(g: string) {
    if (isMatureGenre(g) && !prefs?.adultOk) {
      if (!window.confirm("The 18+ categories (Hentai, gore & blood, violence, A-rated) are for adults only.\n\nAre you 18 or older?")) return;
      savePrefs.mutate({ adultOk: true });
    }
    setF({ ...f, genre: g });
  }
  const myApps = prefs.myApps ?? [];
  const appsOnly = !!prefs.myAppsOnly && myApps.length > 0;
  const toggleApp = (k) =>
    savePrefs.mutate({ myApps: myApps.includes(k) ? myApps.filter((x) => x !== k) : [...myApps, k] });
  const display = useMemo(() => {
    const tagged = (ai ? ai.hits : shown).map((s) => ({ ...s, onApps: onMyApps(watch.data?.[s.externalId]?.offers, myApps) }));
    if (!myApps.length || !watch.data) return tagged;
    const yes = tagged.filter((s) => s.onApps.length);
    return appsOnly ? yes : [...yes, ...tagged.filter((s) => !s.onApps.length)];
  }, [shown, ai, watch.data, myApps, appsOnly]);
  const langs = useMemo(() => ["Any", ...new Set(mine.map((e) => e.original_language).filter(Boolean).sort())], [mine]);
  const loved = topGenresFor(profile, 3);

  // ---------- AI: ask in your own words / explain picks ----------
  const taste = useMemo(() => {
    const rated = mine.filter((e) => e.rating != null).sort((a, b) => Number(b.rating) - Number(a.rating));
    const count = (arr) => {
      const m = new Map();
      for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1);
      return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
    };
    return {
      loved: rated.slice(0, 20).map((e) => `${e.title} (${e.category}${e.original_language ? ", " + e.original_language : ""}, ${e.rating})`),
      disliked: rated.filter((e) => Number(e.rating) <= 6).slice(-6).map((e) => `${e.title} (${e.rating})`),
      genres: topGenresFor(profile, 6),
      languages: count(mine.map((e) => e.original_language).filter(Boolean)).slice(0, 5),
      likedTags: count(mine.flatMap((e) => e.liked_tags ?? [])).slice(0, 8),
      dislikedTags: count(mine.flatMap((e) => e.disliked_tags ?? [])).slice(0, 6),
      library: mine.map((e) => e.title),
    };
  }, [mine, profile]);
  const [askText, setAskText] = useState("");
  const [asking, setAsking] = useState(false);
  const [aiWhy, setAiWhy] = useState({});
  const [explaining, setExplaining] = useState(false);
  const aiError = (r) =>
    r === "AI_NOT_ENABLED"
      ? "AI isn't switched on for this site yet."
      : r === "NO_CREDITS"
        ? "Out of Lovable AI credits for now."
        : r === "RATE_LIMIT"
          ? "Too many AI requests — try again in a minute."
          : "AI couldn't answer right now — try again.";
  async function askAI(e) {
    e?.preventDefault?.();
    const q = askText.trim();
    if (!q) return;
    setAsking(true);
    try {
      const r = await aiSuggest({ data: { prompt: q, taste } });
      if (!r.ok) toast.error(aiError(r.reason));
      else if (!r.hits.length) toast.info("AI didn't find anything new for that — try rephrasing.");
      else setAi({ q, understood: r.understood, hits: r.hits.map((h) => ({ ...h, category: h.kind === "anime" ? "Anime" : h.kind === "tv" ? "Series" : "Movie", match: 0, aiPick: true })) });
    } catch {
      toast.error("AI couldn't answer right now — try again.");
    } finally {
      setAsking(false);
    }
  }
  async function explainAI(list) {
    setExplaining(true);
    try {
      const r = await aiExplain({ data: { picks: list.map((p) => ({ id: p.externalId, title: p.title, year: p.year, genres: p.genres ?? [] })), taste } });
      if (!r.ok) toast.error(aiError(r.reason));
      else setAiWhy((w) => ({ ...w, ...r.reasons }));
    } catch {
      toast.error("AI couldn't answer right now — try again.");
    } finally {
      setExplaining(false);
    }
  }

  async function anchorOn(e) {
    if (searchMode === "franchise") {
      e?.preventDefault?.();
      navTo({ to: "/franchise", search: text.trim() ? { q: text.trim() } : {} });
      return;
    }
    e?.preventDefault?.();
    const q = text.trim().replace(/^(something\s+)?(like|similar to)\s+/i, "");
    if (!q) {
      setAnchor(null);
      return;
    }
    const n = norm(q);
    const own = [...mine, ...theirs].find((x) => x.external_id && (norm(x.title) === n || norm(x.title).includes(n)));
    if (own) {
      setAnchor({ entry: { ...own, rating: Math.max(9, Number(own.rating ?? 9)) }, label: own.title });
      return;
    }
    const [a, t] = await Promise.allSettled([searchAniList(q), tmdbSearch({ data: { q } })]);
    const hit =
      (t.status === "fulfilled" && t.value.ok && t.value.hits[0]) || (a.status === "fulfilled" && a.value[0]) || null;
    if (!hit) return toast.error(`Couldn't find “${q}”.`);
    setAnchor({
      entry: { id: "anchor", title: hit.title, external_id: hit.externalId, source: hit.source, rating: 9, favourite_characters: [] },
      label: hit.title,
    });
  }

  const insertEntry = useMutation({
    mutationFn: async ({ s, status, rating }) => {
      const { error } = await supabase.from("entries").insert({
        title: s.title,
        source: s.source,
        external_id: s.externalId,
        poster_url: s.posterUrl,
        backdrop_url: s.backdropUrl,
        year: s.year,
        category: s.category,
        format: s.format,
        original_language: s.source === "tmdb" ? langName(s.originalLanguage) : s.originalLanguage,
        genres: s.genres,
        status,
        rating: rating ?? null,
        total_episodes: s.episodes,
        runtime_minutes: s.runtime,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["entries"] }),
  });
  const notInterested = useMutation({
    mutationFn: async (s) => {
      const { error } = await supabase
        .from("suggestion_feedback")
        .insert({ external_id: s.externalId, title: s.title, genres: s.genres });
      if (error && error.code !== "23505") throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["suggest-feedback"] }),
  });

  const [detailId, setDetailId] = useState<string | null>(null);
  function act(promise, s, msg) {
    setHidden((h) => new Set(h).add(s.externalId));
    promise.then(
      () => toast.success(msg),
      (e) => {
        setHidden((h) => {
          const n = new Set(h);
          n.delete(s.externalId);
          return n;
        });
        toast.error(e?.code === "23505" ? "Already in your library." : "Couldn't save: " + (e?.message ?? "error"));
      },
    );
  }

  const chip = (on, blue) => "chip" + (blue ? " b" : "") + (on ? " on" : "");
  const group = (label, key, opts, blue) => (
    <div className="fl">
      <span className="lbl" style={{ fontSize: "10px" }}>
        {label}
      </span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        {opts.map((o) => (
          <button key={o} className={chip(f[key] === o, blue)} aria-pressed={String(f[key] === o)} onClick={() => setF({ ...f, [key]: o })}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
  const ratedCount = mine.filter((e) => e.rating != null).length;
  const loading = loadingMine || (seedIds.length > 0 && recs.isLoading);
  const V = { root: "wv" };

  return (
    <>
      <div
        className={"s-suggest " + V.root}
        style={{
          minHeight: "max(100vh, 1400px)",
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
          <Link to="/add">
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
          <Link className="on" to="/suggest" aria-current="page">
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
            <FriendRequestBadge />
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
          <header style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "16px" }}>
            <div>
              <span className="lbl" style={{ color: "#3A86FF" }}>
                Picked from your {ratedCount} rating{ratedCount === 1 ? "" : "s"}
                {loved.length ? ` · you love ${loved.join(", ")}` : ""}
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                What should I watch?
              </h1>
            </div>
            <label className="fl" style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Picks for
              </span>
              <select className="inp" style={{ width: "220px" }} value={forWho} onChange={(e) => setForWho(e.target.value)}>
                <option value="me">Just me</option>
                {friends.map((x) => (
                  <option key={x.otherId} value={x.otherId}>
                    Me + {x.name} (watch together)
                  </option>
                ))}
              </select>
            </label>
          </header>
          <form
            className="glass"
            onSubmit={askAI}
            style={{ padding: "14px 16px", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", borderColor: "rgba(212,175,55,.35)" }}
          >
            <span className="lbl" style={{ fontSize: "10px", color: "#D4AF37", whiteSpace: "nowrap" }}>✨ Ask in your own words</span>
            <input
              className="inp"
              style={{ flex: "1 1 260px", minHeight: "44px" }}
              placeholder="e.g. a dark Telugu thriller under 2 hours, or an anime like Death Note but lighter"
              value={askText}
              onChange={(e) => setAskText(e.target.value)}
              aria-label="Ask for suggestions in your own words"
            />
            <button className={"btn btn-p" + (asking ? " wv-busy" : "")} disabled={asking || !askText.trim()} style={{ minHeight: "44px" }}>
              {asking ? "Thinking…" : "Ask AI"}
            </button>
          </form>
          {ai ? (
            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", fontSize: "14px", color: "#E9E2C6" }}>
              <span>
                ✨ AI picks for <b>“{ai.q}”</b>
                {ai.understood ? <span style={{ color: "#A8B2C1" }}> — {ai.understood}</span> : null}
              </span>
              <a href="#" onClick={(e) => { e.preventDefault(); setAi(null); }}>Back to my usual picks</a>
            </div>
          ) : display.some((p) => !aiWhy[p.externalId]) ? (
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                className={"mini" + (explaining ? " wv-busy" : "")}
                disabled={explaining}
                onClick={() => explainAI(display.filter((p) => !aiWhy[p.externalId]))}
                style={{ borderColor: "rgba(212,175,55,.45)", color: "#E9C46A" }}
              >
                {explaining ? "Writing…" : "✨ Explain these picks with AI"}
              </button>
            </div>
          ) : null}
          {missingPosters ? (
            <div className="glass" style={{ padding: "12px 16px", display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", justifyContent: "space-between" }}>
              <span style={{ fontSize: "14px", color: "#C9D1DC" }}>
                {missingPosters} title{missingPosters === 1 ? "" : "s"} in your library {missingPosters === 1 ? "has" : "have"} no poster or genres yet — filling them in makes these picks smarter.
              </span>
              <button className={"btn btn-g" + (filling ? " wv-busy" : "")} disabled={filling} onClick={onFill} style={{ minHeight: "40px", fontSize: "14px" }}>
                {filling ? "Looking up…" : "Fill in missing posters & details"}
              </button>
            </div>
          ) : null}
          {friend && friend.visibility !== "friends" ? (
            <p style={{ margin: "0", fontSize: "13px", color: "#E9E2C6" }}>
              {friend.name}'s library is private, so these picks only use your taste.
            </p>
          ) : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            <aside
              className="glass"
              aria-label="Suggestion filters"
              style={{ flex: "1 1 300px", maxWidth: "360px", padding: "22px", display: "flex", flexDirection: "column", gap: "20px" }}
            >
              {group("Category", "cat", CATS, false)}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Language
                </span>
                <select className="inp" value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })}>
                  {langs.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Genre
                </span>
                <select className="inp" value={f.genre} onChange={(e) => pickGenre(e.target.value)}>
                  <option>Any</option>
                  {GENRES.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                  <optgroup label="18+ (adults only)">
                    {MATURE_GENRES.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </optgroup>
                </select>
              </label>
              {group("Mood", "mood", MOOD_OPTS, true)}
              {group("Length", "length", LENGTHS, false)}
              <div className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  My apps
                </span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {MY_APPS.map((a) => (
                    <button key={a.key} type="button" className={chip(myApps.includes(a.key), true)} aria-pressed={String(myApps.includes(a.key))} onClick={() => toggleApp(a.key)} style={{ minHeight: "34px", fontSize: "13px", padding: "0 12px" }}>
                      {a.label}
                    </button>
                  ))}
                </div>
                {myApps.length ? (
                  <label style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "13px", fontWeight: 400, color: "#C9D1DC" }}>
                    <input type="checkbox" checked={!!prefs.myAppsOnly} onChange={(e) => savePrefs.mutate({ myAppsOnly: e.target.checked })} />
                    Only show what's on my apps
                  </label>
                ) : (
                  <span style={{ fontSize: "12px", color: "#7D8696", fontWeight: 400 }}>Tick what you subscribe to — those picks come first.</span>
                )}
              </div>
              <form className="fl" onSubmit={anchorOn}>
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Search
                </span>
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  <button type="button" className={chip(searchMode === "like", true)} onClick={() => setSearchMode("like")}>
                    Like a title
                  </button>
                  <button type="button" className={chip(searchMode === "franchise", true)} onClick={() => { setSearchMode("franchise"); setAnchor(null); }}>
                    Franchise / universe
                  </button>
                </div>
                <input
                  className="inp"
                  placeholder={searchMode === "franchise" ? "e.g. Marvel, X-Men, Fast & Furious, Naruto" : "e.g. like Farzi, or Death Note"}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                {anchor ? (
                  <span style={{ fontSize: "12px", color: "#8FB6FF", fontWeight: "400" }}>
                    Showing picks like <b>{anchor.label}</b> ·{" "}
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        setAnchor(null);
                        setText("");
                      }}
                    >
                      clear
                    </a>
                  </span>
                ) : null}
              </form>
              <button className="btn btn-p" style={{ width: "100%" }} onClick={(e) => (searchMode === "franchise" || (text.trim() && !anchor) ? anchorOn(e) : setShuffle(shuffle + 1))}>
                <svg className={recs.isFetching ? "spin" : ""} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
                </svg>
                {searchMode === "franchise" ? "Explore franchise" : text.trim() && !anchor ? "Find similar" : shuffle ? "Shuffle again" : "Shuffle picks"}
              </button>
            </aside>
            <section
              style={{
                flex: "999 1 520px",
                minWidth: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
                gap: "18px",
              }}
            >
              {loading
                ? [0, 1, 2, 3].map((k) => <div key={k} className="wv-skel" style={{ height: "200px" }}></div>)
                : null}
              {!loading && ratedCount === 0 ? (
                <div className="wv-empty" style={{ gridColumn: "1 / -1" }}>
                  <b className="cz" style={{ fontSize: "20px", color: "#F8F9FA" }}>
                    Rate a few titles first
                  </b>
                  <span>Suggestions learn from your ratings — log 3–5 favourites to get started.</span>
                  <Link to="/add" className="btn btn-p">
                    ＋ Log a title
                  </Link>
                </div>
              ) : null}
              {!loading && needDiscover && disc.isFetching && picks.length === 0
                ? [0, 1, 2].map((k) => <div key={"d" + k} className="wv-skel" style={{ height: "200px" }}></div>)
                : null}
              {!loading && appsOnly && shown.length > 0 && display.length === 0 && !watch.isLoading ? (
                <div className="wv-empty" style={{ gridColumn: "1 / -1" }}>
                  <span>None of these picks are on your apps right now.</span>
                  <button className="btn btn-g" onClick={() => savePrefs.mutate({ myAppsOnly: false })}>Show all picks</button>
                </div>
              ) : null}
              {!loading && ratedCount > 0 && shown.length === 0 && !disc.isFetching ? (
                <div className="wv-empty" style={{ gridColumn: "1 / -1" }}>
                  <span>No picks match these filters. Try loosening one (e.g. Length or Mood).</span>
                  <button className="btn btn-g" onClick={() => setF({ cat: "Any", lang: "Any", genre: "Any", mood: "Any", length: "Any" })}>
                    Reset filters
                  </button>
                </div>
              ) : null}
              {!loading
                ? display.map((s, k) => (
                    <article key={s.externalId} className="glass scard st" style={{ animationDelay: (k * 0.05).toFixed(2) + "s" }}>
                      <div
                        className="poster"
                        role="button"
                        tabIndex={0}
                        aria-label={`Details for ${s.title}`}
                        onClick={() => setDetailId(s.externalId)}
                        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setDetailId(s.externalId)}
                        style={{ width: "110px", flex: "none", cursor: "pointer", background: `linear-gradient(165deg, ${accentFor(s.title)}, #0A0A0F 80%)` }}
                      >
                        {s.posterUrl ? <img className="wv-img" src={s.posterUrl} alt="" loading="lazy" /> : null}
                        <span className="ph">POSTER</span>
                        <span className="badge" style={{ background: "rgba(10,10,15,.8)", color: s.aiPick ? "#D4AF37" : "#8FB6FF" }}>
                          {s.aiPick ? "✨ AI pick" : `${s.match}% match`}
                        </span>
                      </div>
                      <div style={{ flex: "1", display: "flex", flexDirection: "column", gap: "8px", minWidth: "0" }}>
                        <h3 style={{ margin: "0", fontSize: "18px" }}>
                          <button
                            onClick={() => setDetailId(s.externalId)}
                            style={{ all: "unset", cursor: "pointer", textDecoration: "underline", textDecorationColor: "rgba(248,249,250,.25)", textUnderlineOffset: "4px" }}
                          >
                            {s.title}
                          </button>
                        </h3>
                        <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                          {[
                            s.category,
                            s.source === "tmdb" ? langName(s.originalLanguage) : s.originalLanguage,
                            s.year,
                            s.episodes ? `${s.episodes} eps` : null,
                            s.quality ? `★ ${s.quality.toFixed(1)} community` : null,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                        <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.5", color: "#E1E6EE" }}>
                          <span className="lbl" style={{ fontSize: "9px", color: s.aiPick || aiWhy[s.externalId] ? "#D4AF37" : s.discovered ? "#D4AF37" : "#E63946" }}>
                            {s.aiPick || aiWhy[s.externalId] ? "✨ Why you'll like it" : s.discovered ? "Top-rated · reviews & IMDb" : "Why you'll like it"} ·{" "}
                          </span>
                          {aiWhy[s.externalId] ?? s.why}
                        </p>
                        {s.onApps?.length ? (
                          <span className="badge" style={{ alignSelf: "flex-start", background: "rgba(46,204,113,.14)", color: "#7CF0A8", padding: "5px 9px" }}>
                            ✓ On your {s.onApps.join(" & ")}
                          </span>
                        ) : null}
                        <WhereToWatch info={watch.data === null ? null : watch.data?.[s.externalId]} loading={watch.isLoading} />
                        {seenOpen === s.externalId ? (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "auto" }}>
                            <RatingSlider compact value={seenRating} onChange={(v) => setSeenRating(v ?? 0)} label={`Your rating for ${s.title}`} />
                            <div style={{ display: "flex", gap: "6px" }}>
                              <button
                                className="mini add"
                                onClick={() => {
                                  setSeenOpen(null);
                                  act(insertEntry.mutateAsync({ s, status: "Completed", rating: seenRating }), s, `Logged ${s.title} · ${seenRating.toFixed(1)}`);
                                }}
                              >
                                Save rating
                              </button>
                              <button className="mini" onClick={() => setSeenOpen(null)}>
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "auto" }}>
                            <button
                              className="mini add"
                              onClick={() => act(insertEntry.mutateAsync({ s, status: "Plan to watch" }), s, `${s.title} added to Plan to watch`)}
                            >
                              ＋ Plan to watch
                            </button>
                            <button className="mini" onClick={() => setDetailId(s.externalId)}>
                              Details
                            </button>
                            <button className="mini" onClick={() => act(notInterested.mutateAsync(s), s, "Got it — fewer like this")}>
                              Not interested
                            </button>
                            <button
                              className="mini"
                              onClick={() => {
                                setSeenRating(8);
                                setSeenOpen(s.externalId);
                              }}
                            >
                              Already seen
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))
                : null}
            </section>
          </div>
        </main>{" "}
      </div>
      {(() => {
        const d = display.find((x) => x.externalId === detailId) ?? null;
        return d ? (
          <SuggestDetail
            s={d}
            why={aiWhy[d.externalId] ?? d.why}
            watchInfo={watch.data === null ? null : watch.data?.[d.externalId]}
            watchLoading={watch.isLoading}
            onClose={() => setDetailId(null)}
            onPlan={() => {
              setDetailId(null);
              act(insertEntry.mutateAsync({ s: d, status: "Plan to watch" }), d, `${d.title} added to Plan to watch`);
            }}
            onSeen={() => {
              setDetailId(null);
              setSeenRating(8);
              setSeenOpen(d.externalId);
            }}
            onSkip={() => {
              setDetailId(null);
              act(notInterested.mutateAsync(d), d, "Got it — fewer like this");
            }}
          />
        ) : null;
      })()}
    </>
  );
}
