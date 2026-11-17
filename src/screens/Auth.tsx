// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useSession, PENDING_INVITE_KEY, RETURN_TO_KEY } from "@/lib/session";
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

function friendlyAuthError(msg = "") {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "Wrong email or password.";
  if (m.includes("email not confirmed")) return "Please confirm your email first — check your inbox.";
  if (m.includes("invalid_invite")) return "That invite code isn't valid or was already used.";
  if (m.includes("consent_required")) return "Please tick the owner-visibility checkbox.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "That email already has an account — try signing in.";
  if (m.includes("password") && m.includes("characters")) return "Password must be at least 6 characters.";
  if (m.includes("database error saving new user"))
    return "Sign-up failed on our side — please try again in a moment.";
  if (m.includes("banned")) return "This account has been suspended by the site owner.";
  return msg || "Something went wrong. Please try again.";
}

export default function AuthScreen() {
  const search = useSearch({ strict: false }) as { invite?: string; mode?: string };
  const V = useDC(Logic, { startOnSignUp: !!search.invite || search.mode === "signup" });
  const nav = useNavigate();
  const { user, loading } = useSession();
  // Send people back to the page they were on before sign-in, else the dashboard.
  const navigate = (o: { to: string }) => {
    let back: string | null = null;
    try {
      back = sessionStorage.getItem(RETURN_TO_KEY);
      sessionStorage.removeItem(RETURN_TO_KEY);
    } catch {}
    if (o.to === "/dashboard" && back && back.startsWith("/") && !back.startsWith("//")) {
      window.location.replace(back);
      return;
    }
    nav({ to: o.to as "/dashboard", replace: true });
  };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState((search.invite ?? "").toUpperCase());
  const [consent, setConsent] = useState(false);
  const sentRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  // Already signed in → straight to the dashboard.
  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  async function signIn(e?: { preventDefault?: () => void }) {
    e?.preventDefault?.();
    if (!email || !password) return toast.error("Enter your email and password.");
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) return toast.error(friendlyAuthError(error.message));
    toast.success("Welcome back!");
    navigate({ to: "/dashboard" });
  }

  async function signUp(e?: { preventDefault?: () => void }) {
    e?.preventDefault?.();
    if (!name.trim()) return toast.error("Tell us what friends call you.");
    if (!email || !password) return toast.error("Enter an email and a password.");
    if (password.length < 6) return toast.error("Password must be at least 6 characters.");
    if (!consent) return toast.error("Please tick the owner-visibility checkbox.");
    setBusy(true);
    const code = invite.trim().toUpperCase();
    if (code) {
      const { data: ok, error: checkErr } = await supabase.rpc("check_invite", { _code: code });
      if (checkErr || ok !== true) {
        setBusy(false);
        return toast.error("That invite code isn't valid or was already used — clear it to sign up without one.");
      }
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
        data: { display_name: name.trim(), invite_code: code, consent: true },
      },
    });
    setBusy(false);
    if (error) return toast.error(friendlyAuthError(error.message));
    if (data.session) {
      toast.success("Your library is ready!");
      navigate({ to: "/dashboard" });
    } else {
      setSentTo(email.trim());
      setTimeout(() => sentRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
      toast.success("Almost there — check your email to confirm your account.");
    }
  }

  async function google() {
    // Google can't carry the invite code through its redirect — park it and redeem after sign-in.
    const code = V.isUp ? invite.trim().toUpperCase() : "";
    try {
      if (code) localStorage.setItem(PENDING_INVITE_KEY, code);
    } catch {}
    // /auth is public, so the broker can land there; the effect above then
    // sees the fresh session and takes the user on to /dashboard.
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: `${window.location.origin}/auth`,
    });
    if (result.error) {
      toast.info("Google sign-in isn't set up yet — use email for now.");
      return;
    }
    if (result.redirected) return; // full-page flow: the browser is already heading back
    toast.success("Welcome!");
    navigate({ to: "/dashboard" });
  }

  async function forgot(e: { preventDefault: () => void }) {
    e.preventDefault();
    if (!email) return toast.error("Type your email above first, then tap “Forgot password?”.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/settings`,
    });
    if (error) return toast.error(friendlyAuthError(error.message));
    toast.success("Password reset link sent — check your email.");
  }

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
            <small className="wv-by wv-by-auth">by <b>R. Phani Dhiren</b></small>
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
            <button className="btn btn-g" style={{ width: "100%" }} onClick={google}>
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
                  <input className="inp" placeholder="What friends call you" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </label>{" "}
              </>
            ) : null}{" "}
            <label className="fl">
              Email
              <input className="inp" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </label>{" "}
            <label className="fl">
              Password
              <input
                className="inp"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (V.isUp ? signUp : signIn)();
                }}
                autoComplete={V.isUp ? "new-password" : "current-password"}
              />
            </label>{" "}
            {V.isUp ? (
              <>
                {" "}
                <label className="fl">
                  Invite code · optional
                  <input
                    className="inp"
                    placeholder="e.g. WV-7K2Q-RED"
                    value={invite}
                    onChange={(e) => setInvite(e.target.value.toUpperCase())}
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
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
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
                {sentTo ? (
                  <div
                    ref={sentRef}
                    role="status"
                    className="wv-sent"
                  >
                    <b>📩 Check your email to finish signing up</b>
                    <span>
                      We sent a confirmation link to <b>{sentTo}</b>. Open it, then come back and sign in.
                      Can't find it? Look in Spam or Promotions.
                    </span>
                  </div>
                ) : null}{" "}
              </>
            ) : null}{" "}
            {V.isIn ? (
              <>
                {" "}
                <button
                  className={"btn btn-p" + (busy ? " wv-busy" : "")}
                  style={{ width: "100%" }}
                  onClick={signIn}
                  disabled={busy}
                >
                  {busy ? "Signing in…" : "Sign in"}
                </button>{" "}
                <a
                  href="#"
                  onClick={forgot}
                  style={{ fontSize: "14px", textAlign: "center", color: "#8FB6FF" }}
                >
                  Forgot password?
                </a>{" "}
              </>
            ) : null}{" "}
            {V.isUp ? (
              <>
                {" "}
                <button
                  className={"btn btn-p" + (busy ? " wv-busy" : "")}
                  style={{ width: "100%" }}
                  onClick={signUp}
                  disabled={busy}
                >
                  {busy ? "Creating…" : "Create my library"}
                </button>{" "}
                <span style={{ fontSize: "12px", color: "#A8B2C1", textAlign: "center" }}>
                  Got a friend's invite code? Add it and you'll be friends automatically.
                </span>{" "}
              </>
            ) : null}{" "}
          </div>{" "}
        </section>{" "}
      </div>
    </>
  );
}
