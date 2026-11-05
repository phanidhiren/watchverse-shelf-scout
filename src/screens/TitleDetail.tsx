// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./title.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { show: false, tick: 1 };
  }
  componentDidMount() {
    this.setState({ tick: 1 });
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const C = 2 * Math.PI * 42;
    const subs = [
      ["Story", 9.5],
      ["Characters", 10],
      ["Voice acting", 9],
      ["Animation", 8.5],
      ["Music", 9],
      ["Ending", 8],
      ["Rewatch value", 9],
    ].map((x, k) => ({
      i: k,
      l: x[0],
      v: x[1],
      dash: (s.tick ? (x[1] / 10) * C : 0).toFixed(1) + " " + C.toFixed(1),
    }));
    return {
      root: m ? "wv" : "wv rm",
      subs,
      replay: () => {
        this.setState({ tick: 0 });
        setTimeout(() => this.setState({ tick: 1 }), 60);
      },
      spoilCls: s.show ? "" : "spoil",
      spoilBtn: s.show ? "Hide" : "Reveal",
      spoilP: String(s.show),
      toggleSpoil: () => this.setState({ show: !s.show }),
    };
  }
}

export default function TitleDetailScreen() {
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-title " + V.root}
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
          <section
            style={{
              position: "relative",
              borderRadius: "24px",
              overflow: "hidden",
              minHeight: "360px",
              padding: "36px",
              display: "flex",
              flexWrap: "wrap",
              gap: "32px",
              alignItems: "flex-end",
              background:
                "linear-gradient(0deg, #0A0A0F 0%, rgba(10,10,15,.4) 55%, transparent 100%), radial-gradient(70% 90% at 80% 20%, rgba(29,78,216,.45), transparent 70%), radial-gradient(60% 80% at 20% 10%, rgba(193,18,31,.55), transparent 70%), #12131A",
              border: "1px solid rgba(248,249,250,.06)",
            }}
          >
            {" "}
            <span className="ph" style={{ position: "absolute", top: "16px", right: "20px" }}>
              BACKDROP · TMDB / ANILIST
            </span>{" "}
            <div
              className="poster st"
              style={{
                width: "200px",
                flex: "none",
                background: "linear-gradient(165deg, #3a0d12, #0A0A0F 80%)",
                boxShadow: "0 30px 60px -20px rgba(0,0,0,.8)",
              }}
            >
              <span className="ph">POSTER</span>
            </div>{" "}
            <div
              style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: "12px" }}
            >
              {" "}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <span
                  className="badge"
                  style={{
                    background: "rgba(248,249,250,.1)",
                    color: "#F8F9FA",
                    border: "1px solid rgba(248,249,250,.4)",
                  }}
                >
                  ✓ Completed
                </span>
                <span
                  className="badge"
                  style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
                >
                  Anime · TV · 2006
                </span>
                <span
                  className="badge"
                  style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
                >
                  Japanese · Sub
                </span>
                <span
                  className="badge"
                  style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
                >
                  Sample
                </span>
              </div>{" "}
              <h1
                className="cz st"
                style={{ margin: "0", fontSize: "52px", fontWeight: "900", lineHeight: "1.05" }}
              >
                Death Note
              </h1>{" "}
              <p style={{ margin: "0", fontSize: "15px", color: "#C9D1DC" }}>
                Madhouse · 37 episodes · Psychological · Thriller · Mystery · Watched on Netflix ·
                2–20 Sep 2026
              </p>{" "}
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
                <Link to="/add" className="btn btn-g">
                  Edit entry
                </Link>
                <button className="btn btn-g">↻ Mark rewatching</button>
                <button className="btn btn-g">Hide from friends</button>
              </div>{" "}
            </div>{" "}
            <div
              style={{
                flex: "none",
                textAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
                padding: "18px 26px",
                borderRadius: "18px",
                background: "rgba(10,10,15,.6)",
                border: "1px solid rgba(212,175,55,.4)",
              }}
            >
              {" "}
              <span className="lbl" style={{ fontSize: "10px" }}>
                Your rating
              </span>{" "}
              <span
                className="bo"
                style={{
                  fontSize: "64px",
                  color: "#D4AF37",
                  lineHeight: "1",
                  textShadow: "0 0 24px rgba(212,175,55,.5)",
                }}
              >
                9.5
              </span>{" "}
              <span style={{ fontSize: "13px", color: "#A8B2C1" }}>out of 10</span>{" "}
            </div>{" "}
          </section>{" "}
          <section
            className="glass"
            style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "20px" }}
          >
            {" "}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="lbl" style={{ margin: "0" }}>
                Ratings breakdown
              </h2>
              <button className="chip" onClick={V.replay}>
                Replay
              </button>
            </div>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
                gap: "18px",
              }}
            >
              {" "}
              {(V.subs || []).map((s, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    {" "}
                    <svg
                      width="104"
                      height="104"
                      viewBox="0 0 104 104"
                      role="img"
                      aria-label={`${s.l} ${s.v} out of 10`}
                    >
                      <defs>
                        <lineargradient id={`g${s.i}`} x1="0" y1="0" x2="1" y2="1">
                          <stop offset="0" stopColor="#E63946"></stop>
                          <stop offset="1" stopColor="#3A86FF"></stop>
                        </lineargradient>
                      </defs>
                      <circle
                        cx="52"
                        cy="52"
                        r="42"
                        fill="none"
                        stroke="#1B1D27"
                        strokeWidth="9"
                      ></circle>
                      <circle
                        className="ring"
                        cx="52"
                        cy="52"
                        r="42"
                        fill="none"
                        stroke={`url(#g${s.i})`}
                        strokeWidth="9"
                        strokeLinecap="round"
                        strokeDasharray={s.dash}
                        transform="rotate(-90 52 52)"
                      ></circle>
                      <text
                        x="52"
                        y="60"
                        textAnchor="middle"
                        fill="#F8F9FA"
                        fontFamily="Black Ops One, Impact, sans-serif"
                        fontSize="24"
                      >
                        {s.v}
                      </text>
                    </svg>{" "}
                    <span className="lbl" style={{ fontSize: "10px", textAlign: "center" }}>
                      {s.l}
                    </span>{" "}
                  </div>{" "}
                </Fragment>
              ))}{" "}
            </div>{" "}
          </section>{" "}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
              gap: "20px",
            }}
          >
            {" "}
            <section
              className="glass"
              style={{
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                borderColor: "rgba(58,134,255,.35)",
              }}
            >
              <h2 className="lbl" style={{ margin: "0", color: "#8FB6FF" }}>
                What I liked
              </h2>
              <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE" }}>
                The cat-and-mouse mind games and how every episode ends on a hook. Two geniuses
                trying to out-think each other is my exact thing.
              </p>
            </section>{" "}
            <section
              className="glass"
              style={{
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                borderColor: "rgba(230,57,70,.35)",
              }}
            >
              <h2 className="lbl" style={{ margin: "0", color: "#FF9AA2" }}>
                What I didn't like
              </h2>
              <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE" }}>
                Second half pacing felt slower for me.
              </p>
            </section>{" "}
          </div>{" "}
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
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <h2 className="lbl" style={{ margin: "0" }}>
                  Favourite characters
                </h2>
                <Link
                  to="/hall"
                  className="lbl"
                  style={{ fontSize: "10px", color: "#8FB6FF", textDecoration: "none" }}
                >
                  In your Hall ›
                </Link>
              </div>{" "}
              <div style={{ display: "flex", gap: "14px" }}>
                {" "}
                <div className="fig" style={{ width: "130px", height: "190px" }}>
                  <div className="in">
                    <div className="phf" style={{ flex: "1" }}>
                      <span className="lbl" style={{ fontSize: "8px", lineHeight: "1.6" }}>
                        IMG
                        <br />
                        Light Yagami
                      </span>
                    </div>
                    <b className="bo" style={{ fontSize: "11px", fontWeight: "400" }}>
                      LIGHT YAGAMI
                    </b>
                  </div>
                </div>{" "}
                <div className="fig" style={{ width: "130px", height: "190px", opacity: ".8" }}>
                  <div className="in">
                    <div className="phf" style={{ flex: "1" }}>
                      <span className="lbl" style={{ fontSize: "8px", lineHeight: "1.6" }}>
                        IMG
                        <br />L
                      </span>
                    </div>
                    <b className="bo" style={{ fontSize: "11px", fontWeight: "400" }}>
                      L
                    </b>
                  </div>
                </div>{" "}
              </div>{" "}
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
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <h2 className="lbl" style={{ margin: "0" }}>
                  Spoiler notes
                </h2>
                <button className="chip" onClick={V.toggleSpoil} aria-pressed={V.spoilP}>
                  {V.spoilBtn}
                </button>
              </div>{" "}
              <p
                className={V.spoilCls}
                style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE" }}
              >
                Your private spoiler notes about the series appear here once revealed.
              </p>{" "}
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                Friends never see spoiler notes unless you share them.
              </span>{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
