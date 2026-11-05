// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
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
    const items = [
      ["Attack on Titan", "Anime · Japanese · 2013", 10, "Completed", "#5a3a1a"],
      ["Death Note", "Anime · Japanese · 2006", 10, "Completed", "#3a0d12"],
      ["Solo Leveling", "Anime · Japanese · 2024", 10, "Completed", "#3b2a6b"],
      ["One Piece", "Anime · Japanese · 1999", 10, "Watching", "#a8471a"],
      ["Steins;Gate", "Anime · Japanese · 2011", 9.5, "Completed", "#2a3a2a"],
      ["Jujutsu Kaisen", "Anime · Japanese · 2020", 9, "Completed", "#1a1a4a"],
      ["Vinland Saga", "Anime · Japanese · 2019", 9, "Completed", "#4a3a2a"],
      ["Demon Slayer", "Anime · Japanese · 2019", 8.5, "Completed", "#5a1a2a"],
      ["Code Geass", "Anime · Japanese · 2006", 9, "Rewatching", "#3a1a4a"],
      ["Haikyu!!", "Anime · Japanese · 2014", 8.5, "On hold", "#6a4a12"],
      ["Mob Psycho 100", "Anime · Japanese · 2016", 8.5, "Completed", "#1a4a4a"],
      ["Spy x Family", "Anime · Japanese · 2022", 8, "Watching", "#4a1a3a"],
    ].map((r, k) => ({
      t: r[0],
      m: r[1],
      r: r[2],
      s: r[3],
      sc: sc[r[3]],
      c: r[4],
      d: (k * 0.04).toFixed(2) + "s",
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

export default function LibraryScreen() {
  const V = useDC(Logic);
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
            <span
              className="badge"
              style={{ marginLeft: "auto", background: "#C1121F", color: "#F8F9FA" }}
            >
              2
            </span>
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
                Your library · 47 titles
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
                  placeholder="Search your library\u2026"
                  style={{ paddingLeft: "42px" }}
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
                <select className="inp" style={{ width: "190px" }}>
                  <option>Rating · high to low</option>
                  <option>Date added</option>
                  <option>Date watched</option>
                  <option>Title A–Z</option>
                  <option>Runtime</option>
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
            <button className="chip on">Anime ✕</button>
            <button className="chip b on">Japanese ✕</button>
            <button className="chip on">Rating 8+ ✕</button>{" "}
            <button className="chip" style={{ background: "transparent" }}>
              Clear all
            </button>{" "}
            <span
              className="badge"
              style={{ marginLeft: "auto", background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
            >
              Sample data
            </span>{" "}
          </div>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            {" "}
            <aside
              className="glass"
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
                <label className="ck">
                  <input type="checkbox" />
                  Movie
                </label>
                <label className="ck">
                  <input type="checkbox" defaultChecked={true} />
                  Anime
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  Series
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  Documentary
                </label>
              </div>{" "}
              <div className="fgrp">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Status
                </span>{" "}
                <label className="ck">
                  <input type="checkbox" />
                  Watching
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  Completed
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  On hold
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  Dropped
                </label>
                <label className="ck">
                  <input type="checkbox" />
                  Plan to watch
                </label>
              </div>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Language
                </span>
                <select className="inp">
                  <option>Japanese</option>
                  <option>English</option>
                  <option>Telugu</option>
                  <option>Hindi</option>
                  <option>Korean</option>
                </select>
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Genre
                </span>
                <select className="inp">
                  <option>All genres</option>
                  <option>Psychological</option>
                  <option>Action</option>
                  <option>Thriller</option>
                  <option>Drama</option>
                </select>
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Min rating · 8
                </span>
                <input
                  type="range"
                  min="0"
                  max="10"
                  step="0.5"
                  defaultValue="8"
                  style={{ accentColor: "#E63946", height: "28px" }}
                />
              </label>{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Platform
                </span>
                <select className="inp">
                  <option>Any</option>
                  <option>Netflix</option>
                  <option>Crunchyroll</option>
                  <option>Prime Video</option>
                </select>
              </label>{" "}
            </aside>{" "}
            <section style={{ flex: "999 1 520px", minWidth: "0" }}>
              {" "}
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
                        <Link to="/title" className="row st" style={{ animationDelay: t.d }}>
                          {" "}
                          <span
                            className="poster"
                            style={{
                              width: "52px",
                              flex: "none",
                              background: `linear-gradient(165deg, ${t.c}, #0A0A0F 78%)`,
                            }}
                          ></span>{" "}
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
