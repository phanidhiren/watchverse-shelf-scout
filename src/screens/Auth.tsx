// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./auth.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { up: null };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const up = this.state.up ?? this.props.startOnSignUp ?? false;
    return {
      root: m ? "wv" : "wv rm",
      isUp: up,
      isIn: !up,
      inTab: up ? "tab" : "tab on",
      upTab: up ? "tab on" : "tab",
      inSel: String(!up),
      upSel: String(up),
      toIn: () => this.setState({ up: false }),
      toUp: () => this.setState({ up: true }),
    };
  }
}

export default function AuthScreen() {
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-auth " + V.root}
        style={{
          minHeight: "max(100vh, 1000px)",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "stretch",
        }}
      >
        {" "}
        <div className="grain" aria-hidden="true"></div>{" "}
        <div className="sweep" aria-hidden="true"></div>{" "}
        <section
          style={{
            flex: "1 1 480px",
            position: "relative",
            padding: "48px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: "40px",
            background:
              "radial-gradient(70% 60% at 30% 30%, rgba(193,18,31,.4), transparent 70%), radial-gradient(70% 60% at 80% 85%, rgba(29,78,216,.45), transparent 70%), #12131A",
            overflow: "hidden",
          }}
        >
          {" "}
          <Link
            to="/"
            className="cz"
            style={{
              fontSize: "24px",
              fontWeight: "900",
              letterSpacing: ".08em",
              color: "#F8F9FA",
              textDecoration: "none",
              position: "relative",
              zIndex: "2",
            }}
          >
            WATCHVERSE
          </Link>{" "}
          <div
            style={{
              position: "relative",
              height: "420px",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {" "}
            <div
              className="fig"
              style={{
                position: "absolute",
                width: "190px",
                height: "290px",
                transform: "translateX(-130px) rotate(-10deg)",
                opacity: ".6",
              }}
            >
              <div className="in">
                <div className="phf"></div>
              </div>
            </div>{" "}
            <div
              className="fig"
              style={{
                position: "absolute",
                width: "190px",
                height: "290px",
                transform: "translateX(130px) rotate(10deg)",
                opacity: ".6",
              }}
            >
              <div className="in">
                <div className="phf"></div>
              </div>
            </div>{" "}
            <div
              className="fig float"
              style={{
                position: "absolute",
                width: "230px",
                height: "340px",
                boxShadow: "0 30px 70px -20px rgba(230,57,70,.7)",
              }}
            >
              <div className="in">
                <div className="holo" aria-hidden="true"></div>
                <span className="lbl" style={{ fontSize: "10px", color: "#D4AF37" }}>
                  ★ Legendary
                </span>
                <div className="phf"></div>
                <b className="bo" style={{ fontSize: "14px", fontWeight: "400" }}>
                  YOUR HALL AWAITS
                </b>
              </div>
            </div>{" "}
          </div>{" "}
          <div
            style={{
              position: "relative",
              zIndex: "2",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              maxWidth: "460px",
            }}
          >
            {" "}
            <h1
              className="cz"
              style={{ margin: "0", fontSize: "38px", fontWeight: "700", lineHeight: "1.2" }}
            >
              Rate. Remember. Discover.
            </h1>{" "}
            <p style={{ margin: "0", fontSize: "16px", color: "#C9D1DC", lineHeight: "1.55" }}>
              Your library is private by default. You choose which friends can see it.
            </p>{" "}
          </div>{" "}
        </section>{" "}
        <section
          style={{
            flex: "1 1 520px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px",
            position: "relative",
            zIndex: "2",
          }}
        >
          {" "}
          <div
            className="glass st"
            style={{
              width: "100%",
              maxWidth: "480px",
              padding: "32px",
              display: "flex",
              flexDirection: "column",
              gap: "22px",
            }}
          >
            {" "}
            <div
              style={{
                display: "flex",
                gap: "6px",
                padding: "5px",
                borderRadius: "14px",
                background: "#12131A",
              }}
              role="tablist"
              aria-label="Account"
            >
              {" "}
              <button className={V.inTab} role="tab" aria-selected={V.inSel} onClick={V.toIn}>
                Sign in
              </button>{" "}
              <button className={V.upTab} role="tab" aria-selected={V.upSel} onClick={V.toUp}>
                Sign up
              </button>{" "}
            </div>{" "}
            <button className="btn btn-g" style={{ width: "100%" }}>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9"></circle>
                <path d="M12 12h8M12 3a9 9 0 0 0 0 18"></path>
              </svg>
              Continue with Google
            </button>{" "}
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div style={{ flex: "1", height: "1px", background: "rgba(248,249,250,.12)" }}></div>
              <span className="lbl" style={{ fontSize: "10px" }}>
                or with email
              </span>
              <div style={{ flex: "1", height: "1px", background: "rgba(248,249,250,.12)" }}></div>
            </div>{" "}
            {V.isUp ? (
              <>
                {" "}
                <label className="fl">
                  Name
                  <input className="inp" placeholder="What friends call you" />
                </label>{" "}
              </>
            ) : null}{" "}
            <label className="fl">
              Email
              <input className="inp" type="email" placeholder="you@example.com" />
            </label>{" "}
            <label className="fl">
              Password
              <input
                className="inp"
                type="password"
                placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"
              />
            </label>{" "}
            {V.isUp ? (
              <>
                {" "}
                <label className="fl">
                  Invite code
                  <input
                    className="inp"
                    placeholder="e.g. WV-7K2Q-RED"
                    style={{
                      fontFamily: "'Black Ops One', Impact, sans-serif",
                      letterSpacing: ".14em",
                    }}
                  />
                </label>{" "}
                <label
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "flex-start",
                    padding: "14px",
                    borderRadius: "12px",
                    background: "rgba(212,175,55,.08)",
                    border: "1px solid rgba(212,175,55,.35)",
                    fontSize: "14px",
                    color: "#E9E2C6",
                    lineHeight: "1.5",
                    cursor: "pointer",
                  }}
                >
                  {" "}
                  <input
                    type="checkbox"
                    style={{
                      width: "20px",
                      height: "20px",
                      marginTop: "1px",
                      accentColor: "#C1121F",
                      flex: "none",
                    }}
                  />{" "}
                  <span>
                    I understand the site owner can view and manage all accounts and entries.
                  </span>{" "}
                </label>{" "}
              </>
            ) : null}{" "}
            {V.isIn ? (
              <>
                {" "}
                <Link to="/dashboard" className="btn btn-p" style={{ width: "100%" }}>
                  Sign in
                </Link>{" "}
                <a href="#" style={{ fontSize: "14px", textAlign: "center", color: "#8FB6FF" }}>
                  Forgot password?
                </a>{" "}
              </>
            ) : null}{" "}
            {V.isUp ? (
              <>
                {" "}
                <Link to="/dashboard" className="btn btn-p" style={{ width: "100%" }}>
                  Create my library
                </Link>{" "}
              </>
            ) : null}{" "}
          </div>{" "}
        </section>{" "}
      </div>
    </>
  );
}
