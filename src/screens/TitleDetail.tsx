// @ts-nocheck
/* Generated from the WATCHVERSE design file — wired to real data. */
import { Fragment, useEffect, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { FriendRequestBadge } from "@/lib/social";
import "./title.css";
import { externalRatings } from "@/lib/media.functions";
import { useWatchProviders, WhereToWatch } from "@/components/WhereToWatch";
import {
  useEntry,
  useUpdateEntry,
  useDeleteEntry,
  SUB_KEYS,
  subLabel,
  getSubs,
  getChars,
  fmtRating,
  accentFor,
} from "@/lib/entries";

const STATUS_BADGE = {
  Completed: { background: "rgba(248,249,250,.1)", color: "#F8F9FA", border: "1px solid rgba(248,249,250,.4)", icon: "✓" },
  Watching: { background: "rgba(58,134,255,.18)", color: "#8FB6FF", border: "1px solid #3A86FF", icon: "●" },
  Rewatching: { background: "rgba(230,57,70,.18)", color: "#FFB3B8", border: "1px solid #E63946", icon: "↻" },
  "On hold": { background: "rgba(168,178,193,.12)", color: "#C9D1DC", border: "1px dashed #A8B2C1", icon: "❚❚" },
  Dropped: { background: "rgba(193,18,31,.18)", color: "#FF9AA2", border: "1px solid #C1121F", icon: "✕" },
  "Plan to watch": { background: "transparent", color: "#8FB6FF", border: "1px dashed #1D4ED8", icon: "＋" },
};

function fmtDate(d) {
  if (!d) return null;
  try {
    return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  } catch {
    return d;
  }
}

function RatingTile({ label, value, sub, color }) {
  return (
    <div className="glass" style={{ padding: "14px 18px", display: "flex", flexDirection: "column", gap: "4px", minWidth: "130px" }}>
      <span className="lbl" style={{ fontSize: "9px" }}>{label}</span>
      <span className="bo" style={{ fontSize: "26px", color }}>{value}</span>
      {sub ? <span style={{ fontSize: "11px", color: "#A8B2C1" }}>{sub}</span> : null}
    </div>
  );
}

export default function TitleDetailScreen() {
  const navigate = useNavigate();
  const { id } = useSearch({ strict: false }) as { id?: string };
  const { data: e, isLoading } = useEntry(id);
  const update = useUpdateEntry();
  const del = useDeleteEntry();
  const [show, setShow] = useState(false);
  const [tick, setTick] = useState(0);
  const [confirmDel, setConfirmDel] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setTick(1), 80);
    return () => clearTimeout(t);
  }, [e?.id]);

  const tmdbId = e?.source === "tmdb" ? e.external_id : null;
  const ext = useQuery({
    queryKey: ["external-ratings", tmdbId],
    enabled: !!tmdbId,
    staleTime: 1000 * 60 * 60 * 24 * 7,
    queryFn: () => externalRatings({ data: { tmdbExternalId: tmdbId } }),
  });

  const watch = useWatchProviders(
    e && e.external_id && e.source !== "manual"
      ? [{ externalId: e.external_id, title: e.title, year: e.year, kind: e.format ?? e.category }]
      : [],
  );

  const V = { root: "wv" };
  const RING_COLORS = ["#E63946", "#C1121F", "#D4AF37", "#3A86FF", "#1D4ED8", "#F8F9FA", "#A8B2C1", "#8FB6FF", "#FF9AA2"];
  const subsObj = e ? getSubs(e) : {};
  const subs = SUB_KEYS.filter((k) => subsObj[k] != null).map((k, i) => {
    const r = 128 - i * 15;
    const C = 2 * Math.PI * r;
    return {
      i,
      r,
      c: RING_COLORS[i % RING_COLORS.length],
      l: subLabel(k, e?.category),
      v: subsObj[k],
      dash: (tick ? (Number(subsObj[k]) / 10) * C : 0).toFixed(1) + " " + C.toFixed(1),
      d: (0.15 + i * 0.1).toFixed(2) + "s",
    };
  });
  const subAvg = subs.length ? subs.reduce((a, s) => a + Number(s.v), 0) / subs.length : null;
  const chars = e ? getChars(e) : [];
  const badge = STATUS_BADGE[e?.status] ?? STATUS_BADGE.Completed;
  const dates = [fmtDate(e?.started_at), fmtDate(e?.finished_at)].filter(Boolean).join(" – ");
  const metaLine = e
    ? [
        e.format,
        e.total_episodes ? `${e.total_episodes} episodes` : null,
        ...(e.genres ?? []).slice(0, 4),
        e.platform ? `Watched on ${e.platform}` : null,
        dates || null,
      ]
        .filter(Boolean)
        .join(" · ")
    : "";

  async function patch(p, msg) {
    try {
      await update.mutateAsync({ id: e.id, patch: p });
      toast.success(msg);
    } catch (err) {
      toast.error("Couldn't update: " + (err?.message ?? "error"));
    }
  }
  async function onDelete() {
    try {
      await del.mutateAsync(e.id);
      toast.success(`Removed “${e.title}” from your library`);
      navigate({ to: "/library" });
    } catch (err) {
      toast.error("Couldn't delete: " + (err?.message ?? "error"));
    }
  }

  const hasExt = ext.data && (ext.data.imdbRating || ext.data.rottenTomatoes || ext.data.metascore);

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
          {isLoading ? (
            <>
              <div className="wv-skel" style={{ height: "360px", borderRadius: "24px" }}></div>
              <div className="wv-skel" style={{ height: "180px" }}></div>
            </>
          ) : null}
          {!isLoading && !e ? (
            <div className="wv-empty">
              <b className="cz" style={{ fontSize: "22px", color: "#F8F9FA" }}>
                Title not found
              </b>
              <span>It may have been deleted, or the link is incomplete.</span>
              <Link to="/library" className="btn btn-p">
                Back to your library
              </Link>
            </div>
          ) : null}
          {e ? (
            <>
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
                  background: `linear-gradient(0deg, #0A0A0F 0%, rgba(10,10,15,.55) 55%, rgba(10,10,15,.15) 100%)${
                    e.backdrop_url ? `, url("${e.backdrop_url}") center / cover no-repeat` : ""
                  }, radial-gradient(70% 90% at 80% 20%, rgba(29,78,216,.45), transparent 70%), radial-gradient(60% 80% at 20% 10%, rgba(193,18,31,.55), transparent 70%), #12131A`,
                  border: "1px solid rgba(248,249,250,.06)",
                }}
              >
                <div
                  className="poster st"
                  style={{
                    width: "200px",
                    flex: "none",
                    background: `linear-gradient(165deg, ${accentFor(e.title)}, #0A0A0F 80%)`,
                    boxShadow: "0 30px 60px -20px rgba(0,0,0,.8)",
                  }}
                >
                  {e.poster_url ? <img className="wv-img" src={e.poster_url} alt={`${e.title} poster`} /> : null}
                  <span className="ph">POSTER</span>
                </div>
                <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <span className="badge" style={{ background: badge.background, color: badge.color, border: badge.border }}>
                      {badge.icon} {e.status}
                    </span>
                    <span className="badge" style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}>
                      {[e.category, e.year].filter(Boolean).join(" · ")}
                    </span>
                    {e.original_language || e.watched_in ? (
                      <span className="badge" style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}>
                        {[e.original_language, e.watched_in].filter(Boolean).join(" · ")}
                      </span>
                    ) : null}
                    {e.status === "Watching" && (e.season || e.episode) ? (
                      <span className="badge" style={{ background: "rgba(58,134,255,.12)", color: "#8FB6FF" }}>
                        {[e.season ? `S${e.season}` : null, e.episode ? `E${e.episode}` : null].filter(Boolean).join(" ")}
                      </span>
                    ) : null}
                    {e.hidden_from_friends ? (
                      <span className="badge" style={{ background: "rgba(193,18,31,.15)", color: "#FF9AA2" }}>
                        Hidden from friends
                      </span>
                    ) : null}
                  </div>
                  <h1 className="cz st" style={{ margin: "0", fontSize: "52px", fontWeight: "900", lineHeight: "1.05" }}>
                    {e.title}
                  </h1>
                  {metaLine ? <p style={{ margin: "0", fontSize: "15px", color: "#C9D1DC" }}>{metaLine}</p> : null}
                  <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginTop: "6px" }}>
                    <Link to="/add" search={{ id: e.id }} className="btn btn-g">
                      Edit entry
                    </Link>
                    <button
                      className="btn btn-g"
                      onClick={() =>
                        e.status === "Rewatching"
                          ? patch({ status: "Completed" }, "Marked as completed")
                          : patch({ status: "Rewatching", rewatch_count: (e.rewatch_count ?? 0) + 1 }, "Enjoy the rewatch!")
                      }
                    >
                      {e.status === "Rewatching" ? "✓ Finish rewatch" : "↻ Mark rewatching"}
                    </button>
                    <button
                      className="btn btn-g"
                      onClick={() =>
                        patch(
                          { hidden_from_friends: !e.hidden_from_friends },
                          e.hidden_from_friends ? "Friends can see this again" : "Hidden from friends",
                        )
                      }
                    >
                      {e.hidden_from_friends ? "Show to friends" : "Hide from friends"}
                    </button>
                    {confirmDel ? (
                      <>
                        <button className="btn btn-d" onClick={onDelete} disabled={del.isPending}>
                          {del.isPending ? "Deleting…" : "Yes, delete"}
                        </button>
                        <button className="btn btn-g" onClick={() => setConfirmDel(false)}>
                          Keep it
                        </button>
                      </>
                    ) : (
                      <button className="btn btn-d" onClick={() => setConfirmDel(true)}>
                        Delete
                      </button>
                    )}
                  </div>
                </div>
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
                  <span className="lbl" style={{ fontSize: "10px" }}>
                    Your rating
                  </span>
                  <span
                    className="bo"
                    style={{ fontSize: "64px", color: "#D4AF37", lineHeight: "1", textShadow: "0 0 24px rgba(212,175,55,.5)" }}
                  >
                    {fmtRating(e.rating)}
                  </span>
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>{e.rating == null ? "not rated yet" : "out of 10"}</span>
                </div>
              </section>
              {tmdbId ? (
                <section style={{ display: "flex", flexWrap: "wrap", gap: "14px", alignItems: "stretch" }}>
                  {ext.isLoading ? (
                    <>
                      <div className="wv-skel" style={{ width: "140px", height: "84px" }}></div>
                      <div className="wv-skel" style={{ width: "140px", height: "84px" }}></div>
                    </>
                  ) : null}
                  {hasExt ? (
                    <>
                      <RatingTile label="You" value={fmtRating(e.rating)} sub="your rating" color="#D4AF37" />
                      {ext.data.imdbRating ? (
                        <RatingTile
                          label="IMDb"
                          value={ext.data.imdbRating}
                          sub={ext.data.imdbVotes ? `${ext.data.imdbVotes} votes` : null}
                          color="#F5C518"
                        />
                      ) : null}
                      {ext.data.rottenTomatoes ? (
                        <RatingTile label="Rotten Tomatoes" value={ext.data.rottenTomatoes} sub="critics" color="#FF6B57" />
                      ) : null}
                      {ext.data.metascore ? (
                        <RatingTile label="Metascore" value={ext.data.metascore} sub="out of 100" color="#8FD18F" />
                      ) : null}
                      <span style={{ alignSelf: "flex-end", fontSize: "11px", color: "#7D8796" }}>Ratings via OMDb</span>
                    </>
                  ) : null}
                </section>
              ) : null}
              {e.external_id && e.source !== "manual" && watch.data !== null ? (
                <section className="glass" style={{ padding: "18px 22px" }}>
                  <WhereToWatch info={watch.data?.[e.external_id]} loading={watch.isLoading} />
                </section>
              ) : null}
              {subs.length ? (
                <section className="glass" style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 className="lbl" style={{ margin: "0" }}>
                      Ratings breakdown
                    </h2>
                    <span style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    {e.rating != null ? (
                      <span className="bo" style={{ fontSize: "34px", color: "#D4AF37", textShadow: "0 0 18px rgba(212,175,55,.55)" }}>
                        {fmtRating(e.rating)}
                        <span style={{ fontSize: "14px", color: "#A8B2C1" }}>/10</span>
                      </span>
                    ) : null}
                    <button
                      className="chip"
                      onClick={() => {
                        setTick(0);
                        setTimeout(() => setTick(1), 60);
                      }}
                    >
                      Replay
                    </button>
                    </span>
                  </div>
                  <div className="wv-rr-wrap">
                    <svg
                      width="280"
                      height="280"
                      viewBox="0 0 280 280"
                      role="img"
                      style={{ maxWidth: "100%", height: "auto", flex: "none" }}
                      aria-label={"Ratings breakdown: " + subs.map((s) => `${s.l} ${s.v}`).join(", ")}
                    >
                      <g transform="rotate(-90 140 140)">
                        {subs.map((s) => (
                          <Fragment key={s.l}>
                            <circle cx="140" cy="140" r={s.r} fill="none" stroke="#1B1D27" strokeWidth="10"></circle>
                            <circle
                              className="wv-rr-arc"
                              cx="140"
                              cy="140"
                              r={s.r}
                              fill="none"
                              stroke={s.c}
                              strokeWidth="10"
                              strokeLinecap="round"
                              strokeDasharray={s.dash}
                              style={{ transitionDelay: s.d }}
                            ></circle>
                          </Fragment>
                        ))}
                      </g>
                      <text x="140" y="142" textAnchor="middle" fill="#F8F9FA" fontFamily="Black Ops One, Impact, sans-serif" fontSize="20">
                        {subAvg == null ? "—" : fmtRating(Math.round(subAvg * 10) / 10)}
                      </text>
                      <text x="140" y="158" textAnchor="middle" fill="#A8B2C1" fontFamily="Black Ops One, Impact, sans-serif" fontSize="9" letterSpacing="2">
                        AVG
                      </text>
                    </svg>
                    <div className="wv-rr-legend">
                      {subs.map((s) => (
                        <div key={s.l} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
                          <span style={{ width: "10px", height: "10px", borderRadius: "3px", background: s.c, flex: "none" }}></span>
                          <span style={{ flex: "1", color: "#C9D1DC" }}>{s.l}</span>
                          <b className="bo" style={{ fontWeight: 400 }}>
                            {s.v}
                          </b>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              ) : null}
              {e.liked_text || e.disliked_text || e.liked_tags?.length || e.disliked_tags?.length ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "20px" }}>
                  <section
                    className="glass"
                    style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "10px", borderColor: "rgba(58,134,255,.35)" }}
                  >
                    <h2 className="lbl" style={{ margin: "0", color: "#8FB6FF" }}>
                      What I liked
                    </h2>
                    {e.liked_tags?.length ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {e.liked_tags.map((x) => (
                          <span key={x} className="chip b on" style={{ cursor: "default" }}>
                            {x}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {e.liked_text || !e.liked_tags?.length ? (
                      <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE", whiteSpace: "pre-line" }}>
                        {e.liked_text || "—"}
                      </p>
                    ) : null}
                  </section>
                  <section
                    className="glass"
                    style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "10px", borderColor: "rgba(230,57,70,.35)" }}
                  >
                    <h2 className="lbl" style={{ margin: "0", color: "#FF9AA2" }}>
                      What I didn't like
                    </h2>
                    {e.disliked_tags?.length ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                        {e.disliked_tags.map((x) => (
                          <span key={x} className="chip on" style={{ cursor: "default" }}>
                            {x}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {e.disliked_text || !e.disliked_tags?.length ? (
                      <p style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE", whiteSpace: "pre-line" }}>
                        {e.disliked_text || "—"}
                      </p>
                    ) : null}
                  </section>
                </div>
              ) : null}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "stretch" }}>
                <section className="glass" style={{ flex: "1 1 380px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 className="lbl" style={{ margin: "0" }}>
                      Favourite characters
                    </h2>
                    <Link to="/hall" className="lbl" style={{ fontSize: "10px", color: "#8FB6FF", textDecoration: "none" }}>
                      In your Hall ›
                    </Link>
                  </div>
                  {chars.length === 0 ? (
                    <span style={{ fontSize: "14px", color: "#A8B2C1" }}>
                      None picked yet — <Link to="/add" search={{ id: e.id }}>edit the entry</Link> to choose favourites.
                    </span>
                  ) : null}
                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                    {chars.map((c, k) => (
                      <div key={c.name} className="fig" style={{ width: "130px", height: "190px", opacity: k === 0 ? 1 : 0.85 }}>
                        <div className="in">
                          <div className="phf" style={{ flex: "1" }}>
                            {c.image_url ? <img className="wv-img" src={c.image_url} alt="" loading="lazy" /> : null}
                            {c.image_url ? null : (
                              <span className="lbl" style={{ fontSize: "8px", lineHeight: "1.6" }}>
                                IMG
                                <br />
                                {c.name}
                              </span>
                            )}
                          </div>
                          <b className="bo" style={{ fontSize: "11px", fontWeight: "400" }}>
                            {c.name.toUpperCase()}
                          </b>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <section className="glass" style={{ flex: "1 1 380px", padding: "24px", display: "flex", flexDirection: "column", gap: "14px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h2 className="lbl" style={{ margin: "0" }}>
                      Spoiler notes
                    </h2>
                    {e.spoiler_notes ? (
                      <button className="chip" onClick={() => setShow(!show)} aria-pressed={String(show)}>
                        {show ? "Hide" : "Reveal"}
                      </button>
                    ) : null}
                  </div>
                  <p
                    className={e.spoiler_notes && !show ? "spoil" : ""}
                    style={{ margin: "0", fontSize: "16px", lineHeight: "1.6", color: "#E1E6EE", whiteSpace: "pre-line" }}
                  >
                    {e.spoiler_notes || "No spoiler notes for this title."}
                  </p>
                  <span style={{ fontSize: "12px", color: "#A8B2C1" }}>Friends never see spoiler notes unless you share them.</span>
                </section>
              </div>
            </>
          ) : null}
        </main>{" "}
      </div>
    </>
  );
}
