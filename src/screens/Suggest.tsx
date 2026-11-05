// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./suggest.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { sel: { 0: 1, 1: 0, 2: 0, 3: 1, 4: 2 }, added: {}, hidden: {}, busy: false };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const defs = [
      ["Category", ["Any", "Anime", "Series", "Movie"]],
      ["Language", ["Any", "Japanese", "English", "Telugu", "Korean"]],
      ["Genre", ["Any", "Psychological", "Action", "Mystery", "Drama"]],
      ["Mood", ["Feel-good", "Mind-bending", "Dark", "Action-heavy", "Emotional"]],
      ["Length", ["Movie", "Short series", "Long series", "Any"]],
    ];
    const groups = defs.map((d, gi) => ({
      n: d[0],
      opts: d[1].map((l, k) => ({
        l,
        cls: "chip" + (gi % 2 ? " b" : "") + (s.sel[gi] === k ? " on" : ""),
        p: String(s.sel[gi] === k),
        pick: () => this.setState({ sel: Object.assign({}, s.sel, { [gi]: k }) }),
      })),
    }));
    const data = [
      [
        "Monster",
        "Anime · Japanese · 2004 · 74 eps",
        96,
        "#2a1a1a",
        "You rated Death Note a 9.5 for its mind games — this is a slow-burn psychological chase with a brilliant antagonist.",
      ],
      [
        "Psycho-Pass",
        "Anime · Japanese · 2012 · 22 eps",
        92,
        "#1a2a4a",
        "Dark, cerebral and morally grey — the same flavour you loved in Death Note and Code Geass.",
      ],
      [
        "Sherlock",
        "Series · English · 2010 · 13 eps",
        90,
        "#1a2a2a",
        "A genius reading people at a glance — right in line with how much you enjoy Patrick Jane.",
      ],
      [
        "Erased",
        "Anime · Japanese · 2016 · 12 eps",
        88,
        "#3a2a1a",
        "Short, tense mystery with a strong hook every episode — and a quick watch between exams.",
      ],
      [
        "Lie to Me",
        "Series · English · 2009 · 48 eps",
        86,
        "#2a1a3a",
        "An expert who reads micro-expressions to crack cases — consultant-style crime like The Mentalist.",
      ],
      [
        "The Promised Neverland",
        "Anime · Japanese · 2019",
        84,
        "#1a3a2a",
        "Kids out-planning adults in a high-stakes escape — strategy and suspense you rate highly.",
      ],
    ];
    const sugs = data
      .filter((_, k) => !s.hidden[k])
      .map((r) => {
        const k = data.indexOf(r);
        return {
          t: r[0],
          m: r[1],
          match: r[2],
          c: r[3],
          why: r[4],
          d: (k * 0.06).toFixed(2) + "s",
          op: 1,
          addL: s.added[k] ? "✓ In Plan-to-watch" : "＋ Plan to watch",
          add: () => this.setState({ added: Object.assign({}, s.added, { [k]: !s.added[k] }) }),
          no: () => this.setState({ hidden: Object.assign({}, s.hidden, { [k]: true }) }),
        };
      });
    return {
      root: m ? "wv" : "wv rm",
      groups,
      sugs,
      spinCls: s.busy ? "spin" : "",
      goLabel: s.busy ? "Finding picks…" : "Suggest me",
      go: () => {
        this.setState({ busy: true, hidden: {} });
        setTimeout(() => this.setState({ busy: false }), 1100);
      },
    };
  }
}

export default function SuggestScreen() {
  const V = useDC(Logic);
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
              <span className="lbl" style={{ color: "#3A86FF" }}>
                AI picks from your 47 entries
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                What should I watch?
              </h1>
              <span className="wv-soon" style={{ marginTop: "10px" }}>
                ✦ Preview · coming in the next update — sample data for now
              </span>
            </div>{" "}
            <span
              className="badge"
              style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
            >
              Sample suggestions · spoiler-free
            </span>{" "}
          </header>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            {" "}
            <aside
              className="glass"
              aria-label="Suggestion filters"
              style={{
                flex: "1 1 300px",
                maxWidth: "360px",
                padding: "22px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {" "}
              {(V.groups || []).map((g, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <div className="fl">
                    <span className="lbl" style={{ fontSize: "10px" }}>
                      {g.n}
                    </span>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                      {(g.opts || []).map((o, __i7) => (
                        <Fragment key={__i7}>
                          <button className={o.cls} onClick={o.pick} aria-pressed={o.p}>
                            {o.l}
                          </button>
                        </Fragment>
                      ))}
                    </div>
                  </div>{" "}
                </Fragment>
              ))}{" "}
              <label className="fl">
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Anything specific?
                </span>
                <textarea
                  className="inp"
                  style={{
                    padding: "12px 14px",
                    minHeight: "90px",
                    resize: "vertical",
                    lineHeight: "1.5",
                  }}
                  defaultValue={"something like Death Note but newer"}
                ></textarea>
              </label>{" "}
              <button className="btn btn-p" onClick={V.go} style={{ width: "100%" }}>
                <svg
                  className={V.spinCls}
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
                {V.goLabel}
              </button>{" "}
            </aside>{" "}
            <section
              style={{
                flex: "999 1 520px",
                minWidth: "0",
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
                gap: "18px",
              }}
            >
              {" "}
              {(V.sugs || []).map((s, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <article
                    className="glass scard st"
                    style={{ animationDelay: s.d, opacity: s.op }}
                  >
                    {" "}
                    <div
                      className="poster"
                      style={{
                        width: "110px",
                        flex: "none",
                        background: `linear-gradient(165deg, ${s.c}, #0A0A0F 80%)`,
                      }}
                    >
                      <span className="ph">POSTER</span>
                      <span
                        className="badge"
                        style={{ background: "rgba(10,10,15,.8)", color: "#8FB6FF" }}
                      >
                        {s.match}% match
                      </span>
                    </div>{" "}
                    <div
                      style={{ flex: "1", display: "flex", flexDirection: "column", gap: "8px" }}
                    >
                      {" "}
                      <h3 style={{ margin: "0", fontSize: "18px" }}>{s.t}</h3>{" "}
                      <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{s.m}</span>{" "}
                      <p
                        style={{
                          margin: "0",
                          fontSize: "14px",
                          lineHeight: "1.5",
                          color: "#E1E6EE",
                        }}
                      >
                        <span className="lbl" style={{ fontSize: "9px", color: "#E63946" }}>
                          Why you'll like it ·{" "}
                        </span>
                        {s.why}
                      </p>{" "}
                      <div
                        style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "auto" }}
                      >
                        {" "}
                        <button className="mini add" onClick={s.add}>
                          {s.addL}
                        </button>{" "}
                        <button className="mini" onClick={s.no}>
                          Not interested
                        </button>{" "}
                        <Link
                          to="/add"
                          className="mini"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            textDecoration: "none",
                          }}
                        >
                          Already seen
                        </Link>{" "}
                      </div>{" "}
                    </div>{" "}
                  </article>{" "}
                </Fragment>
              ))}{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
