// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./dashboard.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { gx: 600, gy: 200 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const recent = [
      ["Solo Leveling", "Anime · 2024", 10, "#3b2a6b"],
      ["Catch Me If You Can", "Movie · 2002", 10, "#6b4a12"],
      ["RRR", "Movie · Telugu · 2022", 9, "#8a5a14"],
      ["Parasite", "Movie · Korean · 2019", 9, "#1f4a3a"],
      ["Planet Earth II", "Documentary · 2016", 9, "#1a4a2a"],
      ["Inception", "Movie · 2010", 8.5, "#1a3a5a"],
    ].map((r, k) => ({
      title: r[0],
      meta: r[1],
      r: r[2],
      c: r[3],
      d: (k * 0.06).toFixed(2) + "s",
    }));
    return {
      root: m ? "wv" : "wv rm",
      recent,
      gx: this.state.gx,
      gy: this.state.gy,
      move: (e) => {
        if (!m) return;
        const r = e.currentTarget.getBoundingClientRect();
        this.setState({
          gx: Math.round(e.clientX - r.left - 210),
          gy: Math.round(e.clientY - r.top - 210),
        });
      },
    };
  }
}

export default function DashboardScreen() {
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-dashboard " + V.root}
        onMouseMove={V.move}
        style={{
          minHeight: "max(100vh, 1360px)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "stretch",
        }}
      >
        {" "}
        <div className="grain" aria-hidden="true"></div>{" "}
        <div className="sweep" aria-hidden="true"></div>{" "}
        <div
          className="glow"
          style={{ left: "0", top: "0", transform: `translate(${V.gx}px, ${V.gy}px)` }}
          aria-hidden="true"
        ></div>{" "}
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
          <Link className="on" to="/dashboard" aria-current="page">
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
            padding: "32px 40px 48px",
            display: "flex",
            flexDirection: "column",
            gap: "32px",
            maxWidth: "1200px",
          }}
        >
          {" "}
          <section
            style={{
              position: "relative",
              borderRadius: "24px",
              padding: "32px",
              overflow: "hidden",
              display: "flex",
              flexWrap: "wrap",
              gap: "32px",
              alignItems: "center",
              background:
                "radial-gradient(70% 90% at 75% 50%, rgba(29,78,216,.3), transparent 70%), radial-gradient(50% 70% at 10% 20%, rgba(193,18,31,.3), transparent 70%), #12131A",
              border: "1px solid rgba(248,249,250,.06)",
            }}
          >
            {" "}
            <div
              className="pt"
              style={{ left: "60%", top: "85%", animationDelay: "-2s" }}
              aria-hidden="true"
            ></div>{" "}
            <div
              className="pt r"
              style={{ left: "80%", top: "90%", animationDelay: "-5s" }}
              aria-hidden="true"
            ></div>{" "}
            <div
              className="pt"
              style={{ left: "92%", top: "70%", animationDelay: "-8s" }}
              aria-hidden="true"
            ></div>{" "}
            <div
              style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "14px" }}
            >
              {" "}
              <span className="lbl" style={{ color: "#E63946" }}>
                Character showcase
              </span>{" "}
              <h1
                className="cz st"
                style={{ margin: "0", fontSize: "40px", fontWeight: "700", lineHeight: "1.15" }}
              >
                Evening, Phani
              </h1>{" "}
              <p
                style={{
                  margin: "0",
                  fontSize: "16px",
                  color: "#C9D1DC",
                  lineHeight: "1.55",
                  maxWidth: "420px",
                }}
              >
                You're on Season 2, Episode 14 of The Mentalist. Your Hall has 6 figures — the top
                three are standing guard.
              </p>{" "}
              <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
                {" "}
                <Link to="/suggest" className="btn btn-p">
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
                  Suggest me
                </Link>{" "}
                <Link
                  to="/add"
                  className="btn"
                  style={{
                    background: "rgba(248,249,250,.04)",
                    border: "1px solid rgba(248,249,250,.2)",
                  }}
                >
                  ＋ Add entry
                </Link>{" "}
              </div>{" "}
            </div>{" "}
            <div
              style={{
                flex: "1 1 520px",
                display: "flex",
                gap: "18px",
                alignItems: "flex-end",
                justifyContent: "center",
              }}
            >
              {" "}
              <div
                className="fig st"
                style={{ width: "170px", height: "250px", opacity: ".85", animationDelay: ".1s" }}
              >
                <div className="in">
                  <div className="holo" aria-hidden="true"></div>
                  <span
                    className="badge"
                    style={{
                      alignSelf: "flex-start",
                      background: "rgba(212,175,55,.15)",
                      color: "#D4AF37",
                    }}
                  >
                    #2
                  </span>
                  <div className="phf">
                    <span className="lbl" style={{ fontSize: "9px", lineHeight: "1.7" }}>
                      IMAGE PLACEHOLDER
                      <br />
                      Light Yagami — Death Note
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "13px", fontWeight: "400" }}>
                    LIGHT YAGAMI
                  </b>
                </div>
              </div>{" "}
              <div
                className="fig float"
                style={{
                  width: "210px",
                  height: "310px",
                  boxShadow: "0 30px 60px -20px rgba(230,57,70,.6)",
                }}
              >
                <div className="in">
                  <div className="holo" aria-hidden="true"></div>
                  <span
                    className="badge"
                    style={{
                      alignSelf: "flex-start",
                      background: "rgba(212,175,55,.15)",
                      color: "#D4AF37",
                      border: "1px solid rgba(212,175,55,.5)",
                    }}
                  >
                    #1 ★ Legendary
                  </span>
                  <div className="phf">
                    <span className="lbl" style={{ fontSize: "10px", lineHeight: "1.7" }}>
                      IMAGE PLACEHOLDER
                      <br />
                      Eren Yeager — Attack on Titan
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "15px", fontWeight: "400" }}>
                    EREN YEAGER
                  </b>
                </div>
              </div>{" "}
              <div
                className="fig st"
                style={{ width: "170px", height: "250px", opacity: ".85", animationDelay: ".2s" }}
              >
                <div className="in">
                  <div className="holo" aria-hidden="true"></div>
                  <span
                    className="badge"
                    style={{
                      alignSelf: "flex-start",
                      background: "rgba(212,175,55,.15)",
                      color: "#D4AF37",
                    }}
                  >
                    #3
                  </span>
                  <div className="phf">
                    <span className="lbl" style={{ fontSize: "9px", lineHeight: "1.7" }}>
                      IMAGE PLACEHOLDER
                      <br />
                      Patrick Jane — The Mentalist
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "13px", fontWeight: "400" }}>
                    PATRICK JANE
                  </b>
                </div>
              </div>{" "}
            </div>{" "}
          </section>{" "}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "16px",
            }}
          >
            {" "}
            <Link
              to="/stats"
              className="glass st"
              style={{ padding: "20px", textDecoration: "none", color: "#F8F9FA" }}
            >
              <span className="lbl" style={{ fontSize: "10px" }}>
                Titles logged
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px" }}>
                47
              </p>
            </Link>{" "}
            <Link
              to="/stats"
              className="glass st"
              style={{
                padding: "20px",
                textDecoration: "none",
                color: "#F8F9FA",
                animationDelay: ".08s",
              }}
            >
              <span className="lbl" style={{ fontSize: "10px" }}>
                Hours watched
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px" }}>
                612
              </p>
            </Link>{" "}
            <Link
              to="/stats"
              className="glass st"
              style={{
                padding: "20px",
                textDecoration: "none",
                color: "#F8F9FA",
                animationDelay: ".16s",
              }}
            >
              <span className="lbl" style={{ fontSize: "10px" }}>
                Average rating
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: "#D4AF37" }}>
                8.7
              </p>
            </Link>{" "}
            <Link
              to="/stats"
              className="glass st"
              style={{
                padding: "20px",
                textDecoration: "none",
                color: "#F8F9FA",
                animationDelay: ".24s",
              }}
            >
              <span className="lbl" style={{ fontSize: "10px" }}>
                Day streak
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: "#E63946" }}>
                12
              </p>
            </Link>{" "}
          </section>{" "}
          <div className="strip" aria-hidden="true"></div>{" "}
          <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {" "}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="lbl" style={{ margin: "0" }}>
                Continue watching
              </h2>
              <span
                className="badge"
                style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}
              >
                Sample
              </span>
            </div>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                gap: "16px",
              }}
            >
              {" "}
              <Link
                to="/title"
                className="glass"
                style={{
                  display: "flex",
                  gap: "16px",
                  padding: "14px",
                  textDecoration: "none",
                  color: "#F8F9FA",
                }}
              >
                {" "}
                <div
                  className="poster"
                  style={{
                    width: "84px",
                    flex: "none",
                    background: "linear-gradient(165deg, #1D4ED8, #0A0A0F 75%)",
                  }}
                >
                  <span className="ph">POSTER</span>
                </div>{" "}
                <div
                  style={{
                    flex: "1",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    justifyContent: "center",
                  }}
                >
                  {" "}
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <b style={{ fontSize: "17px" }}>The Mentalist</b>
                    <span
                      className="badge"
                      style={{
                        background: "rgba(58,134,255,.18)",
                        color: "#8FB6FF",
                        border: "1px solid #3A86FF",
                      }}
                    >
                      ● Watching
                    </span>
                  </div>{" "}
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                    Series · English · Season 2 · Episode 14
                  </span>{" "}
                  <div
                    style={{
                      height: "6px",
                      borderRadius: "6px",
                      background: "#1B1D27",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "62%",
                        height: "100%",
                        background: "linear-gradient(90deg, #C1121F, #3A86FF)",
                      }}
                    ></div>
                  </div>{" "}
                  <span className="lbl" style={{ fontSize: "9px" }}>
                    Paused at 62% · Next up: S2 E15
                  </span>{" "}
                </div>{" "}
              </Link>{" "}
              <Link
                to="/title"
                className="glass"
                style={{
                  display: "flex",
                  gap: "16px",
                  padding: "14px",
                  textDecoration: "none",
                  color: "#F8F9FA",
                }}
              >
                {" "}
                <div
                  className="poster"
                  style={{
                    width: "84px",
                    flex: "none",
                    background: "linear-gradient(165deg, #a8471a, #0A0A0F 75%)",
                  }}
                >
                  <span className="ph">POSTER</span>
                </div>{" "}
                <div
                  style={{
                    flex: "1",
                    display: "flex",
                    flexDirection: "column",
                    gap: "8px",
                    justifyContent: "center",
                  }}
                >
                  {" "}
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <b style={{ fontSize: "17px" }}>One Piece</b>
                    <span
                      className="badge"
                      style={{
                        background: "rgba(58,134,255,.18)",
                        color: "#8FB6FF",
                        border: "1px solid #3A86FF",
                      }}
                    >
                      ● Watching
                    </span>
                  </div>{" "}
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                    Anime · Japanese · Sub · Episode 412
                  </span>{" "}
                  <div
                    style={{
                      height: "6px",
                      borderRadius: "6px",
                      background: "#1B1D27",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "30%",
                        height: "100%",
                        background: "linear-gradient(90deg, #C1121F, #3A86FF)",
                      }}
                    ></div>
                  </div>{" "}
                  <span className="lbl" style={{ fontSize: "9px" }}>
                    Paused at 30% · Next up: Ep 413
                  </span>{" "}
                </div>{" "}
              </Link>{" "}
            </div>{" "}
          </section>{" "}
          <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {" "}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 className="lbl" style={{ margin: "0" }}>
                Recent entries
              </h2>
              <Link
                to="/library"
                className="lbl"
                style={{ fontSize: "11px", color: "#8FB6FF", textDecoration: "none" }}
              >
                Open library ›
              </Link>
            </div>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(140px, 1fr))",
                gap: "18px",
              }}
            >
              {" "}
              {(V.recent || []).map((t, __i4) => (
                <Fragment key={__i4}>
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
                        className="badge"
                        style={{
                          alignSelf: "flex-start",
                          background: "rgba(10,10,15,.75)",
                          color: "#D4AF37",
                        }}
                      >
                        ★ {t.r}
                      </span>
                    </div>{" "}
                    <b style={{ fontSize: "14px" }}>{t.title}</b>
                    <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{t.meta}</span>{" "}
                  </Link>{" "}
                </Fragment>
              ))}{" "}
            </div>{" "}
          </section>{" "}
        </main>{" "}
      </div>
    </>
  );
}
