// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./add.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { mode: "full", sel: 0, rating: 9, half: true, cat: 1, status: 1 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const res = [
      ["Death Note", "Anime · 2006 · 37 eps", "#3a0d12"],
      ["Death Note", "Movie · 2006 · Live-action", "#2a2a3a"],
      ["Death Note: Relight", "Anime special · 2007", "#1a2a4a"],
      ["Death Parade", "Anime · 2015 · 12 eps", "#3a1a3a"],
    ];
    const results = res.map((r, k) => ({
      t: r[0],
      m: r[1],
      c: r[2],
      cls: k === s.sel ? "res on" : "res",
      p: String(k === s.sel),
      pick: () => this.setState({ sel: k }),
    }));
    const stars = Array.from({ length: 10 }, (_, k) => {
      const n = k + 1,
        on = n <= s.rating;
      return {
        cls: on ? "lit" : "",
        fill: on ? "#D4AF37" : "#2A2D3A",
        lab: "Rate " + n + " out of 10",
        pick: () => this.setState({ rating: n }),
      };
    });
    const mk = (list, key, blue) =>
      list.map((l, k) => ({
        l,
        cls: "chip" + (blue ? " b" : "") + (s[key] === k ? " on" : ""),
        p: String(s[key] === k),
        pick: () => this.setState({ [key]: k }),
      }));
    const subs = [
      ["Story", 9.5],
      ["Characters", 10],
      ["Voice acting", 9],
      ["Animation", 8.5],
      ["Music", 9],
      ["Ending", 8],
      ["Rewatch value", 9],
    ].map((x) => ({ l: x[0], v: x[1] }));
    const score = s.rating >= 10 ? "10" : (s.rating + (s.half ? 0.5 : 0)).toString();
    return {
      root: m ? "wv" : "wv rm",
      full: s.mode === "full",
      qCls: s.mode === "quick" ? "chip on" : "chip",
      fCls: s.mode === "full" ? "chip on" : "chip",
      qP: String(s.mode === "quick"),
      fP: String(s.mode === "full"),
      toQuick: () => this.setState({ mode: "quick" }),
      toFull: () => this.setState({ mode: "full" }),
      results,
      selT: res[s.sel][0].toUpperCase(),
      selC: res[s.sel][2],
      stars,
      score,
      halfCls: s.half ? "chip on" : "chip",
      halfP: String(s.half),
      toggleHalf: () => this.setState({ half: !s.half }),
      cats: mk(["Movie", "Anime", "Series", "Documentary", "Other"], "cat", false),
      stats: mk(
        ["Watching", "Completed", "On hold", "Dropped", "Plan to watch", "Rewatching"],
        "status",
        true,
      ),
      subs,
    };
  }
}

export default function AddEntryScreen() {
  const V = useDC(Logic);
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
                New entry
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                Log what you watched
              </h1>
            </div>{" "}
            <div
              style={{
                display: "flex",
                gap: "6px",
                padding: "5px",
                borderRadius: "14px",
                background: "#12131A",
              }}
            >
              {" "}
              <button className={V.qCls} onClick={V.toQuick} aria-pressed={V.qP}>
                Quick add
              </button>{" "}
              <button className={V.fCls} onClick={V.toFull} aria-pressed={V.fP}>
                Full entry
              </button>{" "}
            </div>{" "}
          </header>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            {" "}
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
              {" "}
              <label className="fl">
                Search a title
                <input className="inp" defaultValue="death" />
              </label>{" "}
              <span className="lbl" style={{ fontSize: "10px" }}>
                Results · TMDB + AniList
              </span>{" "}
              {(V.results || []).map((r, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <button className={r.cls} onClick={r.pick} aria-pressed={r.p}>
                    {" "}
                    <span
                      className="poster"
                      style={{
                        width: "46px",
                        flex: "none",
                        background: `linear-gradient(165deg, ${r.c}, #0A0A0F 80%)`,
                      }}
                    ></span>{" "}
                    <span style={{ display: "flex", flexDirection: "column", gap: "3px" }}>
                      <b style={{ fontSize: "15px" }}>{r.t}</b>
                      <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{r.m}</span>
                    </span>{" "}
                  </button>{" "}
                </Fragment>
              ))}{" "}
              <a href="#" style={{ fontSize: "13px", color: "#8FB6FF" }}>
                Not found? Add manually
              </a>{" "}
              <div
                className="poster"
                style={{
                  width: "100%",
                  maxWidth: "220px",
                  alignSelf: "center",
                  marginTop: "8px",
                  background: `linear-gradient(165deg, ${V.selC}, #0A0A0F 80%)`,
                }}
              >
                <span className="ph">POSTER · TMDB / ANILIST</span>
                <b className="bo" style={{ fontSize: "16px", fontWeight: "400" }}>
                  {V.selT}
                </b>
              </div>{" "}
            </section>{" "}
            <section
              style={{
                flex: "999 1 460px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
              }}
            >
              {" "}
              <div
                className="glass"
                style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}
              >
                {" "}
                <span className="lbl">Your rating</span>{" "}
                <div
                  style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "2px" }}
                >
                  {" "}
                  {(V.stars || []).map((s, __i6) => (
                    <Fragment key={__i6}>
                      {" "}
                      <button className="star" onClick={s.pick} aria-label={s.lab}>
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          className={s.cls}
                          aria-hidden="true"
                        >
                          <path
                            d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21.2l1.6-7L2 9.5l7.1-.6z"
                            fill={s.fill}
                          ></path>
                        </svg>
                      </button>{" "}
                    </Fragment>
                  ))}{" "}
                  <button
                    className={V.halfCls}
                    onClick={V.toggleHalf}
                    aria-pressed={V.halfP}
                    style={{ marginLeft: "10px" }}
                  >
                    + ½
                  </button>{" "}
                  <span
                    className="bo"
                    style={{ fontSize: "34px", color: "#D4AF37", marginLeft: "16px" }}
                  >
                    {V.score}
                  </span>
                  <span className="bo" style={{ fontSize: "16px", color: "#A8B2C1" }}>
                    /10
                  </span>{" "}
                </div>{" "}
              </div>{" "}
              <div
                className="glass"
                style={{
                  padding: "24px",
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: "20px",
                }}
              >
                {" "}
                <div className="fl" style={{ gridColumn: "1 / -1" }}>
                  Category
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {(V.cats || []).map((c, __i7) => (
                      <Fragment key={__i7}>
                        <button className={c.cls} onClick={c.pick} aria-pressed={c.p}>
                          {c.l}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </div>{" "}
                <div className="fl" style={{ gridColumn: "1 / -1" }}>
                  Status
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                    {(V.stats || []).map((c, __i7) => (
                      <Fragment key={__i7}>
                        <button className={c.cls} onClick={c.pick} aria-pressed={c.p}>
                          {c.l}
                        </button>
                      </Fragment>
                    ))}
                  </div>
                </div>{" "}
                {V.full ? (
                  <>
                    {" "}
                    <label className="fl">
                      Type / format
                      <select className="inp">
                        <option>Anime series</option>
                        <option>Anime film</option>
                        <option>OVA</option>
                        <option>Film</option>
                        <option>TV series</option>
                        <option>Mini-series</option>
                        <option>Short</option>
                      </select>
                    </label>{" "}
                    <label className="fl">
                      Original language
                      <select className="inp">
                        <option>Japanese</option>
                        <option>English</option>
                        <option>Telugu</option>
                        <option>Hindi</option>
                        <option>Korean</option>
                        <option>Tamil</option>
                      </select>
                    </label>{" "}
                    <div className="fl">
                      Watched in
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button className="chip b on" aria-pressed="true">
                          Sub
                        </button>
                        <button className="chip b">Dub</button>
                        <button className="chip b">Original</button>
                      </div>
                    </div>{" "}
                    <label className="fl">
                      Platform
                      <select className="inp">
                        <option>Netflix</option>
                        <option>Prime Video</option>
                        <option>Crunchyroll</option>
                        <option>JioHotstar</option>
                        <option>Other</option>
                      </select>
                    </label>{" "}
                    <label className="fl">
                      Season
                      <input className="inp" type="number" defaultValue="1" />
                    </label>{" "}
                    <label className="fl">
                      Episode
                      <input className="inp" type="number" defaultValue="37" />
                    </label>{" "}
                    <label className="fl">
                      Started
                      <input className="inp" type="date" defaultValue="2026-09-02" />
                    </label>{" "}
                    <label className="fl">
                      Finished
                      <input className="inp" type="date" defaultValue="2026-09-20" />
                    </label>{" "}
                    <div className="fl" style={{ gridColumn: "1 / -1" }}>
                      Genres & tags
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                        <button className="chip on">Psychological</button>
                        <button className="chip on">Thriller</button>
                        <button className="chip on">Mystery</button>
                        <button className="chip">Supernatural</button>
                        <button className="chip">＋ Add tag</button>
                      </div>
                    </div>{" "}
                  </>
                ) : null}{" "}
              </div>{" "}
              {V.full ? (
                <>
                  {" "}
                  <div
                    className="glass"
                    style={{
                      padding: "24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    {" "}
                    <span className="lbl">Sub-ratings</span>{" "}
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                        gap: "14px 28px",
                      }}
                    >
                      {" "}
                      {(V.subs || []).map((s, __i7) => (
                        <Fragment key={__i7}>
                          {" "}
                          <label className="fl">
                            <span style={{ display: "flex", justifyContent: "space-between" }}>
                              {s.l}
                              <span className="bo" style={{ color: "#D4AF37" }}>
                                {s.v}
                              </span>
                            </span>
                            <input
                              className="rng"
                              type="range"
                              min="0"
                              max="10"
                              step="0.5"
                              defaultValue={s.v}
                            />
                          </label>{" "}
                        </Fragment>
                      ))}{" "}
                    </div>{" "}
                  </div>{" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: "20px",
                    }}
                  >
                    {" "}
                    <label className="fl glass" style={{ padding: "20px" }}>
                      <span style={{ color: "#8FB6FF" }}>What I liked</span>
                      <textarea
                        className="inp"
                        defaultValue={
                          "The cat-and-mouse mind games and how every episode ends on a hook."
                        }
                      ></textarea>
                    </label>{" "}
                    <label className="fl glass" style={{ padding: "20px" }}>
                      <span style={{ color: "#FF9AA2" }}>What I didn't like</span>
                      <textarea
                        className="inp"
                        defaultValue={"Second half pacing felt slower for me."}
                      ></textarea>
                    </label>{" "}
                  </div>{" "}
                  <div
                    className="glass"
                    style={{
                      padding: "24px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "14px",
                    }}
                  >
                    {" "}
                    <span className="lbl">Favourite character · from the cast list</span>{" "}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      <button className="chip on" aria-pressed="true">
                        ★ Light Yagami
                      </button>
                      <button className="chip">L</button>
                      <button className="chip">Ryuk</button>
                      <button className="chip">Misa Amane</button>
                    </div>{" "}
                    <label className="fl">
                      Spoiler notes · blurred until clicked
                      <textarea
                        className="inp spoil"
                        aria-label="Spoiler notes, hidden"
                        defaultValue={"Hidden spoiler notes go here."}
                      ></textarea>
                    </label>{" "}
                  </div>{" "}
                </>
              ) : null}{" "}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  flexWrap: "wrap",
                }}
              >
                {" "}
                <Link to="/dashboard" className="btn btn-g">
                  Cancel
                </Link>{" "}
                <Link to="/title" className="btn btn-p">
                  Save entry
                </Link>{" "}
              </div>{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
