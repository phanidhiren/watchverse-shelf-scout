// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useEntries } from "@/lib/entries";
import { YouVsImdb } from "@/components/YouVsImdb";
import { computeStats, MONTHS } from "@/lib/stats";
import { FriendRequestBadge } from "@/lib/social";
import { DCLogic, useDC, cssStr } from "./dc";
import "./stats.css";

class Logic extends DCLogic {
  renderVals() {
    const m = this.props.motion ?? true;
    const S = this.props.S as any;
    const r = this.props.range as number;
    const kpis = [
      ["Titles logged", S.total, "#F8F9FA", S.thisMonth ? `+${S.thisMonth} this month` : "Nothing new this month"],
      ["Hours watched", S.hours, "#F8F9FA", S.days >= 1 ? `≈ ${S.days} days of screen time` : "Runtime × episodes watched"],
      ["Average rating", S.avg, "#D4AF37", S.avg === "—" ? "Rate a title to see this" : Number(S.avg) >= 8 ? "You rate generously" : "A tough critic"],
      ["Day streak", S.current, "#E63946", `Best: ${S.best} day${S.best === 1 ? "" : "s"}`],
      ["Episodes", S.episodes, "#8FB6FF", S.episodes ? `Anime is ${S.animeShare}% of them` : "Series & anime episodes"],
    ].map((k, i) => ({ l: k[0], v: k[1], c: k[2], s: k[3], d: (i * 0.06).toFixed(2) + "s" }));
    const mx = Math.max(1, ...S.dist);
    const dist = S.dist.map((n, i) => ({
      n,
      l: String(i + 1),
      h: Math.max(3, Math.round((n / mx) * 82)),
      bg:
        i >= 7
          ? "linear-gradient(180deg, #D4AF37, #8a6d1c)"
          : "linear-gradient(180deg, #3A86FF, #1D4ED8)",
    }));
    const mhMax = Math.max(1, ...S.monthHours);
    const months = MONTHS.map((l, i) => ({ l, h: Math.max(2, Math.round((S.monthHours[i] / mhMax) * 88)) }));
    const bars = (rows) => {
      const t = rows[0]?.[1] || 1;
      return rows.map((x) => ({ l: x[0], n: x[1], w: Math.round((x[1] / t) * 100) }));
    };
    const genres = bars(S.genres);
    const langs = bars(S.langs);
    const ranges = ["This month", "This year", "All time"].map((l, k) => ({
      l,
      cls: r === k ? "seg on" : "seg",
      p: String(r === k),
      pick: () => (this.props.setRange as any)(k),
    }));
    return { root: m ? "wv" : "wv rm", kpis, dist, months, genres, langs, heat: this.props.heat, ranges };
  }
}

const CAT_COLOURS = ["#C1121F", "#3A86FF", "#F8F9FA", "#D4AF37", "#8a5cf6"];
const SHADES = ["#1B1D27", "rgba(29,78,216,.45)", "rgba(58,134,255,.75)", "rgba(230,57,70,.8)", "#C1121F"];

export default function StatsScreen() {
  const { data: entries = [], isLoading } = useEntries();
  const [range, setRange] = useState(1);
  const S = useMemo(() => computeStats(entries, (["month", "year", "all"] as const)[range]), [entries, range]);
  // Donut segments (circumference of r=15.9 is ~100).
  const donut = useMemo(() => {
    let acc = 0;
    return S.byCat.map(([cat, n], i) => {
      const pct = S.total ? (n / S.total) * 100 : 0;
      const seg = { cat, n, pct, colour: CAT_COLOURS[i % CAT_COLOURS.length], offset: (25 - acc + 100) % 100 };
      acc += pct;
      return seg;
    });
  }, [S]);
  // Activity grid for the last 35 days.
  const heat = useMemo(() => {
    const perDay = new Map();
    for (const e of entries)
      for (const iso of [e.created_at, e.updated_at]) {
        const d = new Date(iso).toDateString();
        perDay.set(d, (perDay.get(d) ?? 0) + 1);
      }
    return Array.from({ length: 35 }, (_, k) => {
      const d = new Date();
      d.setDate(d.getDate() - (34 - k));
      const n = perDay.get(d.toDateString()) ?? 0;
      return SHADES[Math.min(4, n)];
    });
  }, [entries]);
  const peak = S.monthHours.reduce((b, h, i) => (h > S.monthHours[b] ? i : b), 0);
  const V = useDC(Logic, { S, range, setRange, heat });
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
                Your watch life in numbers
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                Stats
              </h1>

            </div>{" "}
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              {" "}
              {isLoading ? (
                <span className="badge" style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}>
                  Loading…
                </span>
              ) : null}{" "}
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
                  aria-label={"Category split: " + donut.map((d) => `${d.cat} ${Math.round(d.pct)}%`).join(", ")}
                >
                  <circle
                    cx="21"
                    cy="21"
                    r="15.9"
                    fill="none"
                    stroke="#1B1D27"
                    strokeWidth="5"
                  ></circle>
                  {donut.map((d) => (
                    <circle
                      key={d.cat}
                      cx="21"
                      cy="21"
                      r="15.9"
                      fill="none"
                      stroke={d.colour}
                      strokeWidth="5"
                      strokeDasharray={`${d.pct} ${100 - d.pct}`}
                      strokeDashoffset={d.offset}
                    ></circle>
                  ))}{" "}
                  <text
                    x="21"
                    y="22.5"
                    textAnchor="middle"
                    fill="#F8F9FA"
                    fontFamily="Black Ops One, Impact, sans-serif"
                    fontSize="6"
                  >
                    {S.total}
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
                  {donut.length === 0 ? <li style={{ color: "#A8B2C1" }}>No titles in this range yet</li> : null}
                  {donut.map((d) => (
                    <li key={d.cat} style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <span
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          background: d.colour,
                        }}
                      ></span>
                      {d.cat} · {d.n}
                    </li>
                  ))}{" "}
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
                aria-label="Your rating distribution from 1 to 10"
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
              <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                {S.monthHours[peak] > 0
                  ? `Peak: ${MONTHS[peak]} · ${Math.round(S.monthHours[peak])} hrs`
                  : `No hours logged in ${new Date().getFullYear()} yet`}
              </span>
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
          <YouVsImdb entries={entries} />
        </main>{" "}
      </div>
    </>
  );
}
