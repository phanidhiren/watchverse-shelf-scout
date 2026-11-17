// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useMe, greeting } from "@/lib/session";
import { useEntries, getChars, metaLine, fmtRating, accentFor } from "@/lib/entries";
import { minutesWatched, streaks } from "@/lib/stats";
import { hallCharacters } from "@/lib/characters";
import { usePrefs } from "@/lib/prefs";
import { CharacterCheckIn } from "@/components/CharacterCheckIn";
import { useFranchiseProgress } from "@/lib/franchise";
import { FriendRequestBadge } from "@/lib/social";
import { DCLogic, useDC, cssStr } from "./dc";
import "./dashboard.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { gx: 600, gy: 200 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const recent = ((this.props.recent as any[]) ?? []).map((e, k) => ({
      id: e.id,
      title: e.title,
      meta: metaLine(e),
      r: fmtRating(e.rating),
      c: accentFor(e.title),
      img: e.poster_url,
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

const RATED_TO_UNLOCK = 5;

export default function DashboardScreen() {
  const { me } = useMe();
  const { data: entries = [], isLoading } = useEntries();
  const { prefs } = usePrefs();
  const franchises = useFranchiseProgress(entries);
  const pins = prefs.hallPins;
  const D = useMemo(() => {
    const rated = entries.filter((e) => e.rating != null);
    const avg = rated.length
      ? (rated.reduce((a, e) => a + Number(e.rating), 0) / rated.length).toFixed(1)
      : "—";
    const watching = entries.filter((e) => e.status === "Watching" || e.status === "Rewatching");
    // Hero figures: pinned characters first (from the Hall), then your top by character love.
    const all = hallCharacters(entries);
    const pinned = (pins ?? []).map((k) => all.find((h) => h.key === k)).filter((h) => !!h);
    const figs = [...pinned, ...all.filter((h) => !pinned.includes(h))]
      .slice(0, 3)
      .map((h) => ({ name: h.name, title: h.titles[0]?.title ?? "", img: h.img }));
    const unlocked = rated.length >= RATED_TO_UNLOCK;
    const first = watching[0];
    let line = "Log your first title and your Hall of Characters starts filling up.";
    if (entries.length) {
      const prog = first
        ? `You're on ${first.season ? `Season ${first.season}, ` : ""}${
            first.episode ? `Episode ${first.episode}` : "your latest episode"
          } of ${first.title}. `
        : "";
      line = unlocked
        ? `${prog}Your Hall has ${figs.length} figure${figs.length === 1 ? "" : "s"} standing guard.`
        : `${prog}Rate ${RATED_TO_UNLOCK - rated.length} more title${
            RATED_TO_UNLOCK - rated.length === 1 ? "" : "s"
          } to summon your characters.`;
    }
    const hours = Math.round(entries.reduce((a, e) => a + minutesWatched(e), 0) / 60);
    const streak = streaks(entries).current;
    return { rated, avg, watching, figs, unlocked, line, hours, streak };
  }, [entries, pins]);
  const V = useDC(Logic, { recent: entries.slice(0, 6) });
  // Fig slots ordered #2, #1, #3 like the design.
  const slots = [1, 0, 2].map((rank) => ({ rank, f: D.unlocked ? D.figs[rank] : undefined }));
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
            <small className="wv-by">by <b>R. Phani Dhiren</b></small>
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
                {greeting()}, {me?.displayName ?? "there"}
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
                {D.line}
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
              className="wv-figrow"
              style={{
                flex: "1 1 520px",
                display: "flex",
                gap: "18px",
                alignItems: "flex-end",
                justifyContent: "center",
              }}
            >
              {" "}
              {slots.map(({ rank, f }) => (
                <Fragment key={rank}>
                  <div
                    className={rank === 0 ? "fig float" : "fig st"}
                    style={
                      rank === 0
                        ? { width: "210px", height: "310px", boxShadow: "0 30px 60px -20px rgba(230,57,70,.6)" }
                        : {
                            width: "170px",
                            height: "250px",
                            opacity: ".85",
                            animationDelay: rank === 1 ? ".1s" : ".2s",
                          }
                    }
                  >
                    <div className="in">
                      <div className="holo" aria-hidden="true"></div>
                      <span
                        className="badge"
                        style={{
                          alignSelf: "flex-start",
                          background: "rgba(212,175,55,.15)",
                          color: "#D4AF37",
                          ...(rank === 0 ? { border: "1px solid rgba(212,175,55,.5)" } : {}),
                        }}
                      >
                        {rank === 0 ? "#1 ★ Legendary" : `#${rank + 1}`}
                      </span>
                      <div className="phf">
                        {f?.img ? <img className="wv-img" src={f.img} alt="" loading="lazy" /> : null}
                        {f?.img ? null : (
                          <span className="lbl" style={{ fontSize: rank === 0 ? "10px" : "9px", lineHeight: "1.7" }}>
                            {f ? (
                              <>
                                {f.name}
                                <br />
                                {f.title}
                              </>
                            ) : D.unlocked ? (
                              <>
                                PICK A FAVOURITE
                                <br />
                                CHARACTER WHILE RATING
                              </>
                            ) : (
                              <>
                                LOCKED
                                <br />
                                {D.rated.length} / {RATED_TO_UNLOCK} RATED
                              </>
                            )}
                          </span>
                        )}
                      </div>
                      <b className="bo" style={{ fontSize: rank === 0 ? "15px" : "13px", fontWeight: "400" }}>
                        {f ? f.name.toUpperCase() : rank === 0 ? "YOUR #1" : `YOUR #${rank + 1}`}
                      </b>
                    </div>
                  </div>{" "}
                </Fragment>
              ))}{" "}
            </div>
          </section>{" "}
          {D.unlocked ? <CharacterCheckIn entries={entries} /> : null}
          {franchises.length ? (
            <section style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "12px" }}>
                <h2 className="lbl" style={{ margin: 0 }}>Franchises in progress</h2>
                <Link to="/franchise" style={{ fontSize: "13px" }}>Explore all →</Link>
              </div>
              <div className="wv-frstrip">
                {franchises.map((p) => (
                  <Link key={p.key} to="/franchise" search={{ key: p.key }} className="wv-frcard">
                    <b>{p.name}</b>
                    <span>
                      {p.watched >= p.total ? "Completed ✓" : `${p.watched} of ${p.total} watched`}
                    </span>
                    <i style={{ ["--p" as string]: `${Math.round((100 * p.watched) / Math.max(1, p.total))}%` }} />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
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
                {isLoading ? "…" : entries.length}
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
                {isLoading ? "…" : D.hours}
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
                {isLoading ? "…" : D.avg}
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
                {isLoading ? "…" : D.streak}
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
            </div>{" "}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
                gap: "16px",
              }}
            >
              {" "}
              {isLoading ? (
                <>
                  <div className="wv-skel" style={{ height: "150px" }}></div>
                  <div className="wv-skel" style={{ height: "150px" }}></div>
                </>
              ) : null}
              {!isLoading && D.watching.length === 0 ? (
                <div className="wv-empty" style={{ gridColumn: "1 / -1", padding: "28px" }}>
                  <span>Nothing in progress. Mark a title as “Watching” to track your episodes here.</span>
                  <Link to="/add" className="btn btn-g">＋ Log something</Link>
                </div>
              ) : null}
              {D.watching.slice(0, 4).map((e) => {
                const pct =
                  e.total_episodes && e.episode
                    ? Math.min(100, Math.round((e.episode / e.total_episodes) * 100))
                    : null;
                return (
                  <Link
                    key={e.id}
                    to="/title"
                    search={{ id: e.id }}
                    className="glass"
                    style={{
                      display: "flex",
                      gap: "16px",
                      padding: "14px",
                      textDecoration: "none",
                      color: "#F8F9FA",
                    }}
                  >
                    <div
                      className="poster"
                      style={{
                        width: "84px",
                        flex: "none",
                        background: `linear-gradient(165deg, ${accentFor(e.title)}, #0A0A0F 75%)`,
                      }}
                    >
                      {e.poster_url ? <img className="wv-img" src={e.poster_url} alt="" loading="lazy" /> : null}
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
                      <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                        <b style={{ fontSize: "17px" }}>{e.title}</b>
                        <span
                          className="badge"
                          style={{
                            background: "rgba(58,134,255,.18)",
                            color: "#8FB6FF",
                            border: "1px solid #3A86FF",
                          }}
                        >
                          ● {e.status}
                        </span>
                      </div>{" "}
                      <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                        {[
                          e.category,
                          e.original_language,
                          e.watched_in,
                          e.season ? `Season ${e.season}` : null,
                          e.episode ? `Episode ${e.episode}` : null,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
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
                            width: `${pct ?? 8}%`,
                            height: "100%",
                            background: "linear-gradient(90deg, #C1121F, #3A86FF)",
                          }}
                        ></div>
                      </div>{" "}
                      <span className="lbl" style={{ fontSize: "9px" }}>
                        {pct != null ? `${pct}% done` : "In progress"}
                        {e.episode ? ` · Next up: Ep ${e.episode + 1}` : ""}
                      </span>{" "}
                    </div>{" "}
                  </Link>
                );
              })}{" "}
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
              {isLoading
                ? [0, 1, 2, 3, 4, 5].map((k) => (
                    <div key={k} className="wv-skel" style={{ aspectRatio: "2 / 3" }}></div>
                  ))
                : null}
              {!isLoading && entries.length === 0 ? (
                <div className="wv-empty" style={{ gridColumn: "1 / -1" }}>
                  <b className="cz" style={{ fontSize: "20px", color: "#F8F9FA" }}>
                    Your library is empty
                  </b>
                  <span>Log your first title to start your WATCHVERSE.</span>
                  <Link to="/add" className="btn btn-p">＋ Add entry</Link>
                </div>
              ) : null}
              {(V.recent || []).map((t, __i4) => (
                <Fragment key={__i4}>
                  {" "}
                  <Link
                    to="/title"
                    search={{ id: t.id }}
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
                      {t.img ? <img className="wv-img" src={t.img} alt="" loading="lazy" /> : null}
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
