// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./stats.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { range: 1 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const r = this.state.range;
    const f = [0.35, 1, 1.6][r];
    const kpis = [
      ["Titles logged", Math.round(47 * f), "#F8F9FA", "+6 this month"],
      ["Hours watched", Math.round(612 * f), "#F8F9FA", "≈ 25 days of screen time"],
      ["Average rating", "8.7", "#D4AF37", "You rate generously"],
      ["Day streak", 12, "#E63946", "Best: 19 days"],
      ["Episodes", Math.round(1384 * f), "#8FB6FF", "Anime is 81% of them"],
    ].map((k, i) => ({ l: k[0], v: k[1], c: k[2], s: k[3], d: (i * 0.06).toFixed(2) + "s" }));
    const dn = [0, 0, 1, 0, 1, 3, 6, 11, 13, 12];
    const mx = Math.max(...dn);
    const dist = dn.map((n, i) => ({
      n,
      l: String(i + 1),
      h: Math.max(3, Math.round((n / mx) * 82)),
      bg:
        i >= 7
          ? "linear-gradient(180deg, #D4AF37, #8a6d1c)"
          : "linear-gradient(180deg, #3A86FF, #1D4ED8)",
    }));
    const mh = [22, 30, 41, 28, 35, 52, 47, 60, 55, 78, 40, 18];
    const months = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ].map((l, i) => ({ l, h: Math.round((mh[i] / 78) * 88) }));
    const bars = (rows) => {
      const t = rows[0][1];
      return rows.map((x) => ({ l: x[0], n: x[1], w: Math.round((x[1] / t) * 100) }));
    };
    const genres = bars([
      ["Psychological", 18],
      ["Action", 16],
      ["Thriller", 13],
      ["Mystery", 11],
      ["Drama", 9],
      ["Comedy", 6],
    ]);
    const langs = bars([
      ["Japanese", 26],
      ["English", 14],
      ["Telugu", 4],
      ["Korean", 2],
      ["Hindi", 1],
    ]);
    const shades = [
      "#1B1D27",
      "rgba(29,78,216,.45)",
      "rgba(58,134,255,.75)",
      "rgba(230,57,70,.8)",
      "#C1121F",
    ];
    const seed = [
      0, 1, 2, 0, 3, 4, 2, 1, 0, 2, 3, 1, 0, 4, 3, 2, 2, 1, 0, 1, 3, 4, 4, 2, 1, 3, 2, 4, 3, 4, 4,
      3, 4, 4, 4,
    ];
    const heat = seed.map((v) => shades[v]);
    const ranges = ["This month", "This year", "All time"].map((l, k) => ({
      l,
      cls: r === k ? "seg on" : "seg",
      p: String(r === k),
      pick: () => this.setState({ range: k }),
    }));
    return { root: m ? "wv" : "wv rm", kpis, dist, months, genres, langs, heat, ranges };
  }
}

export default function StatsScreen() {
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-stats " + V.root}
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
          <Link className="on" to="/stats" aria-current="page">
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
                Your watch life in numbers
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                Stats
              </h1>
              <span className="wv-soon" style={{ marginTop: "10px" }}>
                ✦ Preview · coming in the next update — sample data for now
              </span>
            </div>{" "}
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              {" "}
              <span
                className="badge"
                style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
              >
                Sample data
              </span>{" "}
              <div
                style={{
                  display: "flex",
                  gap: "4px",
                  padding: "4px",
                  borderRadius: "12px",
                  background: "#12131A",
                }}
                role="group"
                aria-label="Range"
              >
                {(V.ranges || []).map((r, __i5) => (
                  <Fragment key={__i5}>
                    <button className={r.cls} onClick={r.pick} aria-pressed={r.p}>
                      {r.l}
                    </button>
                  </Fragment>
                ))}
              </div>{" "}
            </div>{" "}
          </header>{" "}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "16px",
            }}
          >
            {" "}
            {(V.kpis || []).map((k, __i3) => (
              <Fragment key={__i3}>
                {" "}
                <div className="glass st" style={{ padding: "20px", animationDelay: k.d }}>
                  <span className="lbl" style={{ fontSize: "10px" }}>
                    {k.l}
                  </span>
                  <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: k.c }}>
                    {k.v}
                  </p>
                  <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{k.s}</span>
                </div>{" "}
              </Fragment>
            ))}{" "}
          </section>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "stretch" }}>
            {" "}
            <section
              className="glass"
              style={{
                flex: "1 1 340px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              {" "}
              <h2 className="lbl" style={{ margin: "0" }}>
                By category
              </h2>{" "}
              <div style={{ display: "flex", gap: "24px", alignItems: "center", flexWrap: "wrap" }}>
                {" "}
                <svg
                  width="190"
                  height="190"
                  viewBox="0 0 42 42"
                  role="img"
                  aria-label="Category split: Anime 55%, Movies 25%, Series 15%, Documentary 5%"
                >
                  {" "}
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#1B1D27"
                    strokeWidth="5"
                  ></circle>{" "}
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#C1121F"
                    strokeWidth="5"
                    strokeDasharray="55 45"
                    strokeDashoffset="25"
                  ></circle>{" "}
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#3A86FF"
                    strokeWidth="5"
                    strokeDasharray="25 75"
                    strokeDashoffset="70"
                  ></circle>{" "}
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#F8F9FA"
                    strokeWidth="5"
                    strokeDasharray="15 85"
                    strokeDashoffset="45"
                  ></circle>{" "}
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#D4AF37"
                    strokeWidth="5"
                    strokeDasharray="5 95"
                    strokeDashoffset="30"
                  ></circle>{" "}
                  <text
                    x="21"
                    y="22.5"
                    textAnchor="middle"
                    fill="#F8F9FA"
                    fontFamily="Black Ops One, Impact, sans-serif"
                    fontSize="6"
                  >
                    47
                  </text>{" "}
                  <text
                    x="21"
                    y="27"
                    textAnchor="middle"
                    fill="#A8B2C1"
                    fontFamily="Inter, sans-serif"
                    fontSize="2.4"
                  >
                    TITLES
                  </text>{" "}
                </svg>{" "}
                <ul
                  style={{
                    listStyle: "none",
                    margin: "0",
                    padding: "0",
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                    fontSize: "14px",
                  }}
                >
                  {" "}
                  <li style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "3px",
                        background: "#C1121F",
                      }}
                    ></span>
                    Anime · 26
                  </li>{" "}
                  <li style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "3px",
                        background: "#3A86FF",
                      }}
                    ></span>
                    Movies · 12
                  </li>{" "}
                  <li style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "3px",
                        background: "#F8F9FA",
                      }}
                    ></span>
                    Series · 7
                  </li>{" "}
                  <li style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <span
                      style={{
                        width: "12px",
                        height: "12px",
                        borderRadius: "3px",
                        background: "#D4AF37",
                      }}
                    ></span>
                    Documentary · 2
                  </li>{" "}
                </ul>{" "}
              </div>{" "}
            </section>{" "}
            <section
              className="glass"
              style={{
                flex: "2 1 480px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
            >
              {" "}
              <h2 className="lbl" style={{ margin: "0" }}>
                Rating distribution
              </h2>{" "}
              <div
                style={{ display: "flex", alignItems: "flex-end", gap: "10px", height: "200px" }}
                role="img"
                aria-label="Most ratings are between 8 and 10"
              >
                {" "}
                {(V.dist || []).map((b, __i5) => (
                  <Fragment key={__i5}>
                    {" "}
                    <div
                      style={{
                        flex: "1",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: "6px",
                        height: "100%",
                        justifyContent: "flex-end",
                      }}
                    >
                      {" "}
                      <span className="bo" style={{ fontSize: "12px", color: "#C9D1DC" }}>
                        {b.n}
                      </span>{" "}
                      <div
                        className="bar"
                        style={{
                          width: "100%",
                          height: `${b.h}%`,
                          borderRadius: "6px 6px 2px 2px",
                          background: b.bg,
                        }}
                      ></div>{" "}
                      <span className="lbl" style={{ fontSize: "10px" }}>
                        {b.l}
                      </span>{" "}
                    </div>{" "}
                  </Fragment>
                ))}{" "}
              </div>{" "}
            </section>{" "}
          </div>{" "}
          <section
            className="glass"
            style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "18px" }}
          >
            {" "}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="lbl" style={{ margin: "0" }}>
                Hours watched per month
              </h2>
              <span style={{ fontSize: "13px", color: "#A8B2C1" }}>Peak: October · 78 hrs</span>
            </div>{" "}
            <div style={{ display: "flex", alignItems: "flex-end", gap: "14px", height: "220px" }}>
              {" "}
              {(V.months || []).map((b, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <div
                    style={{
                      flex: "1",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "6px",
                      height: "100%",
                      justifyContent: "flex-end",
                    }}
                  >
                    {" "}
                    <div
                      className="bar"
                      style={{
                        width: "100%",
                        height: `${b.h}%`,
                        borderRadius: "6px 6px 2px 2px",
                        background: "linear-gradient(180deg, #E63946, #1D4ED8)",
                      }}
                    ></div>{" "}
                    <span className="lbl" style={{ fontSize: "10px" }}>
                      {b.l}
                    </span>{" "}
                  </div>{" "}
                </Fragment>
              ))}{" "}
            </div>{" "}
          </section>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "stretch" }}>
            {" "}
            <section
              className="glass"
              style={{
                flex: "1 1 380px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {" "}
              <h2 className="lbl" style={{ margin: "0" }}>
                Top genres
              </h2>{" "}
              {(V.genres || []).map((g, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}
                    >
                      <span>{g.l}</span>
                      <span className="bo" style={{ color: "#C9D1DC" }}>
                        {g.n}
                      </span>
                    </div>
                    <div
                      style={{
                        height: "8px",
                        borderRadius: "8px",
                        background: "#1B1D27",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        className="bar"
                        style={{
                          height: "100%",
                          width: `${g.w}%`,
                          background: "linear-gradient(90deg, #C1121F, #3A86FF)",
                        }}
                      ></div>
                    </div>
                  </div>{" "}
                </Fragment>
              ))}{" "}
            </section>{" "}
            <section
              className="glass"
              style={{
                flex: "1 1 380px",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {" "}
              <h2 className="lbl" style={{ margin: "0" }}>
                Top languages
              </h2>{" "}
              {(V.langs || []).map((g, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <div
                      style={{ display: "flex", justifyContent: "space-between", fontSize: "14px" }}
                    >
                      <span>{g.l}</span>
                      <span className="bo" style={{ color: "#C9D1DC" }}>
                        {g.n}
                      </span>
                    </div>
                    <div
                      style={{
                        height: "8px",
                        borderRadius: "8px",
                        background: "#1B1D27",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        className="bar"
                        style={{
                          height: "100%",
                          width: `${g.w}%`,
                          background: "linear-gradient(90deg, #1D4ED8, #3A86FF)",
                        }}
                      ></div>
                    </div>
                  </div>{" "}
                </Fragment>
              ))}{" "}
              <h2 className="lbl" style={{ margin: "12px 0 0" }}>
                Watch streak · last 5 weeks
              </h2>{" "}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  gap: "6px",
                  maxWidth: "320px",
                }}
              >
                {" "}
                {(V.heat || []).map((h, __i5) => (
                  <Fragment key={__i5}>
                    <span className="hm" style={{ background: h }}></span>
                  </Fragment>
                ))}{" "}
              </div>{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
