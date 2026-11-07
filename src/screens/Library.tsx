// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useEntries, metaLine, fmtRating, accentFor, STATUS_COLOUR, CATEGORIES, STATUSES } from "@/lib/entries";
import { FriendRequestBadge } from "@/lib/social";
import { DCLogic, useDC, cssStr } from "./dc";
import "./library.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { view: 0 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const v = this.state.view;
    const sc = {
      Completed: "#F8F9FA",
      Watching: "#8FB6FF",
      "On hold": "#C9D1DC",
      Rewatching: "#FFB3B8",
    };
    const items = ((this.props.items as any[]) ?? []).map((e, k) => ({
      id: e.id,
      t: e.title,
      m: metaLine(e),
      r: fmtRating(e.rating),
      s: e.status,
      sc: STATUS_COLOUR[e.status] ?? "#C9D1DC",
      c: accentFor(e.title),
      img: e.poster_url,
      d: (Math.min(k, 20) * 0.04).toFixed(2) + "s",
    }));
    const views = ["Grid", "List", "Poster wall"].map((l, k) => ({
      l,
      cls: v === k ? "vt on" : "vt",
      p: String(v === k),
      pick: () => this.setState({ view: k }),
    }));
    return {
      root: m ? "wv" : "wv rm",
      items,
      views,
      isGrid: v === 0,
      isList: v === 1,
      isWall: v === 2,
    };
  }
}

const SORTS = ["Rating · high to low", "Date added", "Date watched", "Title A–Z"] as const;

export default function LibraryScreen() {
  const { data: entries = [], isLoading } = useEntries();
  const [q, setQ] = useState("");
  // Filters start open on laptops and folded on phones; the button toggles them on both.
  const [fOpen, setFOpen] = useState(true);
  useEffect(() => {
    if (window.matchMedia("(max-width: 760px)").matches) setFOpen(false);
  }, []);
  const [cats, setCats] = useState<string[]>([]);
  const [stats, setStats] = useState<string[]>([]);
  const [lang, setLang] = useState("Any");
  const [genre, setGenre] = useState("All genres");
  const [minR, setMinR] = useState(0);
  const [platform, setPlatform] = useState("Any");
  const [sort, setSort] = useState<string>(SORTS[1]);

  const opts = useMemo(() => {
    const uniq = (xs: (string | null | undefined)[]) =>
      [...new Set(xs.filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b));
    return {
      langs: uniq(entries.map((e) => e.original_language)),
      genres: uniq(entries.flatMap((e) => [...(e.genres ?? []), ...(e.tags ?? [])])),
      platforms: uniq(entries.map((e) => e.platform)),
    };
  }, [entries]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = entries.filter(
      (e) =>
        (!needle || e.title.toLowerCase().includes(needle)) &&
        (!cats.length || cats.includes(e.category)) &&
        (!stats.length || stats.includes(e.status)) &&
        (lang === "Any" || e.original_language === lang) &&
        (genre === "All genres" || (e.genres ?? []).includes(genre) || (e.tags ?? []).includes(genre)) &&
        (minR === 0 || (e.rating != null && Number(e.rating) >= minR)) &&
        (platform === "Any" || e.platform === platform),
    );
    list = [...list];
    if (sort === "Rating · high to low") list.sort((a, b) => Number(b.rating ?? -1) - Number(a.rating ?? -1));
    else if (sort === "Date watched")
      list.sort((a, b) => String(b.finished_at ?? b.started_at ?? "").localeCompare(String(a.finished_at ?? a.started_at ?? "")));
    else if (sort === "Title A–Z") list.sort((a, b) => a.title.localeCompare(b.title));
    return list;
  }, [entries, q, cats, stats, lang, genre, minR, platform, sort]);

  const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const active = [
    ...cats.map((c) => ({ l: c, blue: false, off: () => toggle(cats, setCats, c) })),
    ...stats.map((c) => ({ l: c, blue: true, off: () => toggle(stats, setStats, c) })),
    ...(lang !== "Any" ? [{ l: lang, blue: true, off: () => setLang("Any") }] : []),
    ...(genre !== "All genres" ? [{ l: genre, blue: false, off: () => setGenre("All genres") }] : []),
    ...(minR > 0 ? [{ l: `Rating ${minR}+`, blue: false, off: () => setMinR(0) }] : []),
    ...(platform !== "Any" ? [{ l: platform, blue: true, off: () => setPlatform("Any") }] : []),
  ];
  const clearAll = () => {
    setCats([]); setStats([]); setLang("Any"); setGenre("All genres"); setMinR(0); setPlatform("Any"); setQ("");
  };
  const V = useDC(Logic, { items: filtered });
  return (
    <>
      <div
        className={"s-library " + V.root}
        style={{
          minHeight: "max(100vh, 1500px)",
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
          <Link className="on" to="/library" aria-current="page">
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
          {" "}
          <header
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "flex-end",
              gap: "16px",
            }}
          >
            {" "}
            <div>
              <span className="lbl" style={{ color: "#E63946" }}>
                Your library · {entries.length} title{entries.length === 1 ? "" : "s"}
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                Library
              </h1>
            </div>{" "}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
              {" "}
              <label style={{ position: "relative", width: "300px", maxWidth: "100%" }}>
                <span className="lbl" style={{ position: "absolute", left: "-9999px" }}>
                  Search library
                </span>
                <input
                  className="inp"
                  placeholder="Search your library…"
                  style={{ paddingLeft: "42px" }}
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                />
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#A8B2C1"
                  strokeWidth="2"
                  strokeLinecap="round"
                  style={{ position: "absolute", left: "14px", top: "15px" }}
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7"></circle>
                  <path d="M20 20l-4-4"></path>
                </svg>
              </label>{" "}
              <label
                className="fl"
                style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}
              >
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Sort
                </span>
                <select
                  className="inp"
                  style={{ width: "190px" }}
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  {SORTS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>{" "}
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  padding: "4px",
                  borderRadius: "12px",
                  background: "#12131A",
                }}
                role="group"
                aria-label="View"
              >
                {" "}
                {(V.views || []).map((v, __i5) => (
                  <Fragment key={__i5}>
                    <button className={v.cls} onClick={v.pick} aria-pressed={v.p}>
                      {v.l}
                    </button>
                  </Fragment>
                ))}{" "}
              </div>{" "}
              <Link to="/add" className="btn btn-p">
                ＋ Add entry
              </Link>{" "}
            </div>{" "}
          </header>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
            {" "}
            <span className="lbl" style={{ fontSize: "10px", marginRight: "6px" }}>
              Active filters
            </span>{" "}
            {active.length === 0 ? (
              <span style={{ fontSize: "13px", color: "#A8B2C1" }}>None — showing everything</span>
            ) : null}
            {active.map((x) => (
              <button key={x.l} className={x.blue ? "chip b on" : "chip on"} onClick={x.off}>
                {x.l} ✕
              </button>
            ))}{" "}
            {active.length || q ? (
              <button className="chip" style={{ background: "transparent" }} onClick={clearAll}>
                Clear all
              </button>
            ) : null}{" "}
            <span style={{ marginLeft: "auto", fontSize: "13px", color: "#A8B2C1" }}>
              Showing {filtered.length} of {entries.length}
            </span>{" "}
          </div>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            {" "}
            <div style={{ flexBasis: "100%", display: "flex" }}>
            <button
                type="button"
                className="chip wv-ftoggle"
                aria-expanded={fOpen}
                onClick={() => setFOpen((o) => !o)}
              >
                {fOpen ? "Hide filters" : `Filters${active.length ? ` · ${active.length}` : ""}`}
              </button>
            </div>
            <aside
              className={"glass wv-filters" + (fOpen ? " open" : "")}
              aria-label="Filters"
              style={{
                flex: "1 1 220px",
                maxWidth: "250px",
                padding: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "22px",
              }}
            >
              {" "}
              <div className="fgrp">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Category
                </span>{" "}
                {CATEGORIES.map((c) => (
                  <label key={c} className="ck">
                    <input type="checkbox" checked={cats.includes(c)} onChange={() => toggle(cats, setCats, c)} />
                    {c}
                  </label>
                ))}
              </div>{" "}
              <div className="fgrp">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Status
                </span>{" "}
                {STATUSES.map((c) => (
                  <label key={c} className="ck">
                    <input type="checkbox" checked={stats.includes(c)} onChange={() => toggle(stats, setStats, c)} />
                    {c}
                  </label>
                ))}
              </div>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Language
                </span>
                <select className="inp" value={lang} onChange={(e) => setLang(e.target.value)}>
                  <option>Any</option>
                  {opts.langs.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Genre
                </span>
                <select className="inp" value={genre} onChange={(e) => setGenre(e.target.value)}>
                  <option>All genres</option>
                  {opts.genres.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Min rating · {minR === 0 ? "any" : minR}
                </span>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  value={minR}
                  onChange={(e) => setMinR(Number(e.target.value))}
                  style={{ accentColor: "#E63946", height: "28px" }}
                />
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Platform
                </span>
                <select className="inp" value={platform} onChange={(e) => setPlatform(e.target.value)}>
                  <option>Any</option>
                  {opts.platforms.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>{" "}
            </aside>{" "}
            <section style={{ flex: "999 1 520px", minWidth: "0" }}>
              {isLoading ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                    gap: "22px",
                  }}
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
                    <div key={k} className="wv-skel" style={{ aspectRatio: "2 / 3" }}></div>
                  ))}
                </div>
              ) : null}
              {!isLoading && entries.length === 0 ? (
                <div className="wv-empty">
                  <b className="cz" style={{ fontSize: "22px", color: "#F8F9FA" }}>
                    Your library is empty
                  </b>
                  <span>Log your first title — rate it, say what you loved, and it lands here.</span>
                  <Link to="/add" className="btn btn-p">
                    ＋ Log your first title
                  </Link>
                </div>
              ) : null}
              {!isLoading && entries.length > 0 && filtered.length === 0 ? (
                <div className="wv-empty">
                  <span>No titles match these filters.</span>
                  <button className="btn btn-g" onClick={clearAll}>
                    Clear filters
                  </button>
                </div>
              ) : null}
              {V.isGrid ? (
                <>
                  {" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                      gap: "22px",
                    }}
                  >
                    {" "}
                    {(V.items || []).map((t, __i6) => (
                      <Fragment key={__i6}>
                        {" "}
                        <Link
                          to="/title"
                          search={{ id: t.id }}
                          className="st"
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                            textDecoration: "none",
                            color: "#F8F9FA",
                            animationDelay: t.d,
                          }}
                        >
                          {" "}
                          <div
                            className="poster"
                            style={{ background: `linear-gradient(165deg, ${t.c}, #0A0A0F 78%)` }}
                          >
                            {t.img ? <img className="wv-img" src={t.img} alt="" loading="lazy" /> : null}
                            <span className="ph">POSTER</span>
                            <span
                              style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                              }}
                            >
                              <span
                                className="badge"
                                style={{ background: "rgba(10,10,15,.75)", color: "#D4AF37" }}
                              >
                                ★ {t.r}
                              </span>
                              <span
                                className="badge"
                                style={{ background: "rgba(10,10,15,.75)", color: t.sc }}
                              >
                                {t.s}
                              </span>
                            </span>
                          </div>{" "}
                          <b style={{ fontSize: "14px" }}>{t.t}</b>
                          <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{t.m}</span>{" "}
                        </Link>{" "}
                      </Fragment>
                    ))}{" "}
                  </div>{" "}
                </>
              ) : null}{" "}
              {V.isList ? (
                <>
                  {" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {" "}
                    {(V.items || []).map((t, __i6) => (
                      <Fragment key={__i6}>
                        {" "}
                        <Link to="/title" search={{ id: t.id }} className="row st" style={{ animationDelay: t.d }}>
                          {" "}
                          <span
                            className="poster"
                            style={{
                              width: "52px",
                              flex: "none",
                              background: `linear-gradient(165deg, ${t.c}, #0A0A0F 78%)`,
                            }}
                          >
                            {t.img ? <img className="wv-img" src={t.img} alt="" loading="lazy" /> : null}
                          </span>{" "}
                          <span
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              gap: "4px",
                            }}
                          >
                            <b style={{ fontSize: "16px" }}>{t.t}</b>
                            <span style={{ fontSize: "13px", color: "#A8B2C1" }}>{t.m}</span>
                          </span>{" "}
                          <span
                            className="badge"
                            style={{ background: "rgba(248,249,250,.06)", color: t.sc }}
                          >
                            {t.s}
                          </span>{" "}
                          <span
                            className="bo"
                            style={{
                              fontSize: "22px",
                              color: "#D4AF37",
                              minWidth: "60px",
                              textAlign: "right",
                            }}
                          >
                            {t.r}
                          </span>{" "}
                        </Link>{" "}
                      </Fragment>
                    ))}{" "}
                  </div>{" "}
                </>
              ) : null}{" "}
              {V.isWall ? (
                <>
                  {" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fill, minmax(104px, 1fr))",
                      gap: "8px",
                    }}
                  >
                    {" "}
                    {(V.items || []).map((t, __i6) => (
                      <Fragment key={__i6}>
                        {" "}
                        <Link
                          to="/title"
                          search={{ id: t.id }}
                          aria-label={t.t}
                          className="st"
                          style={{ animationDelay: t.d }}
                        >
                          <div
                            className="poster"
                            style={{
                              background: `linear-gradient(165deg, ${t.c}, #0A0A0F 78%)`,
                              borderRadius: "6px",
                            }}
                          >
                            {t.img ? <img className="wv-img" src={t.img} alt="" loading="lazy" /> : null}
                            <span className="ph">{t.t}</span>
                          </div>
                        </Link>{" "}
                      </Fragment>
                    ))}{" "}
                  </div>{" "}
                </>
              ) : null}{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
