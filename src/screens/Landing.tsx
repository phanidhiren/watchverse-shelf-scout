// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useEffect } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useSession } from "@/lib/session";
import { DCLogic, useDC, cssStr } from "./dc";
import "./landing.css";

class Logic extends DCLogic {
  renderVals() {
    const m = this.props.motion ?? true;
    return { root: m ? "wv" : "wv rm" };
  }
}

export default function LandingScreen() {
  // Already signed in on this browser → skip the homepage and open your dashboard.
  const { user, loading } = useSession();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard", replace: true });
  }, [user, loading, navigate]);
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-landing " + V.root}
        style={{
          minHeight: "max(100vh, 1500px)",
          background:
            "radial-gradient(60% 50% at 80% 18%, rgba(29,78,216,.32), transparent 70%), radial-gradient(50% 45% at 8% 10%, rgba(193,18,31,.32), transparent 70%), #0A0A0F",
        }}
      >
        {" "}
        <div className="grain" aria-hidden="true"></div>{" "}
        <div className="sweep" aria-hidden="true"></div>{" "}
        <div
          className="pt"
          style={{ left: "70%", top: "50%", animationDelay: "-2s" }}
          aria-hidden="true"
        ></div>{" "}
        <div
          className="pt r"
          style={{ left: "84%", top: "46%", animationDelay: "-6s" }}
          aria-hidden="true"
        ></div>{" "}
        <div
          className="pt"
          style={{ left: "92%", top: "40%", animationDelay: "-9s" }}
          aria-hidden="true"
        ></div>{" "}
        <div
          className="pt r"
          style={{ left: "12%", top: "60%", animationDelay: "-4s" }}
          aria-hidden="true"
        ></div>{" "}
        <div
          style={{
            maxWidth: "1280px",
            margin: "0 auto",
            padding: "0 40px",
            position: "relative",
            zIndex: "2",
          }}
        >
          {" "}
          <header
            className="top"
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              padding: "28px 0",
            }}
          >
            {" "}
            <span
              className="cz"
              style={{ fontSize: "22px", fontWeight: "900", letterSpacing: ".08em" }}
            >
              WATCHVERSE
              <small className="wv-by wv-by-keep">by <b>AshBorn</b></small>
            </span>{" "}
            <nav
              aria-label="Primary"
              style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "center" }}
            >
              {" "}
              <a className="nl" href="#features">
                Features
              </a>{" "}
              <a className="nl" href="#hall">
                Hall of Characters
              </a>{" "}
              <a className="nl" href="#how">
                How it works
              </a>{" "}
              <Link to="/auth" className="btn btn-g" style={{ minHeight: "44px" }}>
                Sign in
              </Link>{" "}
            </nav>{" "}
          </header>{" "}
          <section
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "48px",
              alignItems: "center",
              padding: "56px 0 80px",
            }}
          >
            {" "}
            <div
              style={{ flex: "1 1 480px", display: "flex", flexDirection: "column", gap: "22px" }}
            >
              {" "}
              <span className="lbl st" style={{ color: "#E63946" }}>
                Invite-only · For people who actually watch
              </span>{" "}
              <h1
                className="cz st"
                style={{
                  margin: "0",
                  fontSize: "64px",
                  fontWeight: "900",
                  lineHeight: "1.08",
                  letterSpacing: ".03em",
                  animationDelay: ".08s",
                }}
              >
                Every frame you've watched, remembered.
              </h1>{" "}
              <p
                className="st"
                style={{
                  margin: "0",
                  fontSize: "19px",
                  color: "#C9D1DC",
                  lineHeight: "1.6",
                  maxWidth: "540px",
                  animationDelay: ".16s",
                }}
              >
                Log movies, series and anime. Rate them, say what you loved and what you didn't —
                and get suggestions that actually know your taste.
              </p>{" "}
              <div
                className="st"
                style={{ display: "flex", gap: "14px", flexWrap: "wrap", animationDelay: ".24s" }}
              >
                {" "}
                <Link to="/auth" search={{ mode: "signup" }} className="btn btn-p">
                  Create your account
                </Link>{" "}
                <Link to="/auth" className="btn btn-g">
                  I already have an account
                </Link>{" "}
              </div>{" "}
            </div>{" "}
            <div
              id="hall"
              className="wv-figrow"
              style={{
                flex: "1 1 520px",
                display: "flex",
                gap: "20px",
                alignItems: "flex-end",
                justifyContent: "center",
                minHeight: "420px",
              }}
            >
              {" "}
              <div
                className="fig st"
                style={{ width: "180px", height: "270px", opacity: ".85", animationDelay: ".2s" }}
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
                      CHARACTER
                      <br />
                      IMAGE
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "13px", fontWeight: "400" }}>
                    YOUR #2
                  </b>
                </div>
              </div>{" "}
              <div
                className="fig float"
                style={{
                  width: "230px",
                  height: "350px",
                  boxShadow:
                    "0 30px 70px -20px rgba(230,57,70,.6), 0 0 50px -10px rgba(58,134,255,.5)",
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
                      YOUR FAVOURITE
                      <br />
                      CHARACTER
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "15px", fontWeight: "400" }}>
                    SUMMONED BY YOUR RATINGS
                  </b>
                </div>
              </div>{" "}
              <div
                className="fig st"
                style={{ width: "180px", height: "270px", opacity: ".85", animationDelay: ".3s" }}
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
                      CHARACTER
                      <br />
                      IMAGE
                    </span>
                  </div>
                  <b className="bo" style={{ fontSize: "13px", fontWeight: "400" }}>
                    YOUR #3
                  </b>
                </div>
              </div>{" "}
            </div>{" "}
          </section>{" "}
          <div className="strip" aria-hidden="true"></div>{" "}
          <section
            id="features"
            style={{ padding: "80px 0", display: "flex", flexDirection: "column", gap: "32px" }}
          >
            {" "}
            <div
              style={{ display: "flex", flexDirection: "column", gap: "10px", maxWidth: "640px" }}
            >
              {" "}
              <span className="lbl" style={{ color: "#3A86FF" }}>
                What's inside
              </span>{" "}
              <h2 className="cz" style={{ margin: "0", fontSize: "40px", fontWeight: "700" }}>
                Built around your taste
              </h2>{" "}
            </div>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "20px",
              }}
            >
              {" "}
              <div
                className="glass feat"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {" "}
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#E63946"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 2l2.9 6.9 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 21.2l1.6-7L2 9.5l7.1-.6z"></path>
                </svg>{" "}
                <h3 className="bo" style={{ margin: "0", fontSize: "18px", fontWeight: "400" }}>
                  LOG & RATE
                </h3>{" "}
                <p style={{ margin: "0", fontSize: "15px", color: "#A8B2C1", lineHeight: "1.55" }}>
                  0–10 ratings, sub-scores for story, characters and music, plus what you liked
                  and didn't.
                </p>{" "}
              </div>{" "}
              <div
                className="glass feat"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {" "}
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#3A86FF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"></path>
                </svg>{" "}
                <h3 className="bo" style={{ margin: "0", fontSize: "18px", fontWeight: "400" }}>
                  SUGGEST ME
                </h3>{" "}
                <p style={{ margin: "0", fontSize: "15px", color: "#A8B2C1", lineHeight: "1.55" }}>
                  Pick a mood, language and length — get picks that explain why they fit you.
                  Spoiler-free.
                </p>{" "}
              </div>{" "}
              <div
                className="glass feat"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {" "}
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="2"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M7 21h10M9 21v-3h6v3M8 4h8v7a4 4 0 0 1-8 0z"></path>
                </svg>{" "}
                <h3 className="bo" style={{ margin: "0", fontSize: "18px", fontWeight: "400" }}>
                  HALL OF CHARACTERS
                </h3>{" "}
                <p style={{ margin: "0", fontSize: "15px", color: "#A8B2C1", lineHeight: "1.55" }}>
                  Rate five titles and your favourite characters appear as collectible figure cards.
                </p>{" "}
              </div>{" "}
              <div
                className="glass feat"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "12px" }}
              >
                {" "}
                <svg
                  width="30"
                  height="30"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#E63946"
                  strokeWidth="2"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <circle cx="9" cy="8" r="3.5"></circle>
                  <circle cx="17" cy="9" r="2.5"></circle>
                  <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 20c0-2.5 1.5-4.5 4-4.5"></path>
                </svg>{" "}
                <h3 className="bo" style={{ margin: "0", fontSize: "18px", fontWeight: "400" }}>
                  FRIENDS & TASTE MATCH
                </h3>{" "}
                <p style={{ margin: "0", fontSize: "15px", color: "#A8B2C1", lineHeight: "1.55" }}>
                  Share only when both of you agree. See your taste match and plan watch-together
                  nights.
                </p>{" "}
              </div>{" "}
            </div>{" "}
          </section>{" "}
          <section
            id="how"
            style={{ padding: "0 0 90px", display: "flex", flexDirection: "column", gap: "32px" }}
          >
            {" "}
            <h2 className="cz" style={{ margin: "0", fontSize: "40px", fontWeight: "700" }}>
              Three steps in
            </h2>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
                gap: "20px",
              }}
            >
              {" "}
              <div style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>
                <span
                  className="bo"
                  style={{ fontSize: "44px", color: "#E63946", lineHeight: "1" }}
                >
                  01
                </span>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "18px" }}>Sign up</h3>
                  <p style={{ margin: "0", color: "#A8B2C1", lineHeight: "1.55" }}>
                    Sign-up is invite-only — use the invite code you got with your access. One code, one account.
                  </p>
                </div>
              </div>{" "}
              <div style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>
                <span
                  className="bo"
                  style={{ fontSize: "44px", color: "#3A86FF", lineHeight: "1" }}
                >
                  02
                </span>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "18px" }}>Log what you watch</h3>
                  <p style={{ margin: "0", color: "#A8B2C1", lineHeight: "1.55" }}>
                    Search any title, rate it, note what worked and what didn't.
                  </p>
                </div>
              </div>{" "}
              <div style={{ display: "flex", gap: "18px", alignItems: "flex-start" }}>
                <span
                  className="bo"
                  style={{ fontSize: "44px", color: "#D4AF37", lineHeight: "1" }}
                >
                  03
                </span>
                <div>
                  <h3 style={{ margin: "0 0 6px", fontSize: "18px" }}>Summon your Hall</h3>
                  <p style={{ margin: "0", color: "#A8B2C1", lineHeight: "1.55" }}>
                    After five ratings, your characters arrive — and suggestions get sharp.
                  </p>
                </div>
              </div>{" "}
            </div>{" "}
            <div
              className="glass"
              style={{
                padding: "36px",
                display: "flex",
                flexWrap: "wrap",
                gap: "20px",
                justifyContent: "space-between",
                alignItems: "center",
                marginTop: "20px",
              }}
            >
              {" "}
              <h2 className="cz" style={{ margin: "0", fontSize: "30px", fontWeight: "700" }}>
                Your next favourite is waiting.
              </h2>{" "}
              <Link to="/auth" search={{ mode: "signup" }} className="btn btn-p">
                Create your account
              </Link>{" "}
            </div>{" "}
          </section>{" "}
          <footer
            style={{
              padding: "28px 0 40px",
              borderTop: "1px solid rgba(248,249,250,.08)",
              display: "flex",
              flexWrap: "wrap",
              gap: "16px",
              justifyContent: "space-between",
            }}
          >
            {" "}
            <span className="cz" style={{ fontSize: "16px", fontWeight: "700" }}>
              WATCHVERSE
            </span>{" "}
            <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
              Title data and images from TMDB and AniList.
            </span>{" "}
          </footer>{" "}
        </div>{" "}
      </div>
    </>
  );
}
