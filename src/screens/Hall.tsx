// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { useEntries, getChars, fmtRating } from "@/lib/entries";
import { useState } from "react";
import { hallCharacters } from "@/lib/characters";
import { usePrefs } from "@/lib/prefs";
import { toast } from "sonner";
import { CharacterCheckIn, CastPicker, LoveEditor } from "@/components/CharacterCheckIn";
import { FriendRequestBadge } from "@/lib/social";
import { DCLogic, useDC, cssStr } from "./dc";
import "./hall.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { sel: 0, rx: 0, ry: 0, hx: 30, hy: 20, lock: false };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const pins: string[] = (this.props.pins as string[]) ?? [];
    const data = ((this.props.chars as any[]) ?? []).map((c) => [c.name, c.title, c.cat, c.r, c.why, c.img, c.entryId, c.key]);
    const rated = Number(this.props.rated ?? 0);
    const reallyLocked = rated < 5;
    const noChars = !reallyLocked && data.length === 0;
    if (!data.length) data.push(["Your #1", "—", "—", "—", "rated it highly", null, null]);
    const f = data[Math.min(s.sel, data.length - 1)];
    const feat = {
      name: f[0],
      title: f[1],
      cat: f[2],
      r: f[3],
      why: f[4],
      rank: Math.min(s.sel, data.length - 1) + 1,
      img: f[5],
      entryId: f[6],
      upper: f[0].toUpperCase(),
      tier: s.sel < 3 ? "★ Legendary" : "◆ Epic",
      score: f[3] === "—" ? "love not set yet" : "love " + f[3] + "/10",
    };
    const figs = data.map((d, k) => ({
      name: d[0],
      upper: d[0].toUpperCase(),
      title: d[1],
      img: d[5],
      p: String(k === s.sel),
      d: (k * 0.06).toFixed(2) + "s",
      pinMark: d[7] && pins.includes(d[7]) ? "PINNED" : "",
      style:
        k === s.sel
          ? "background: linear-gradient(135deg, #E63946, #0A0A0F 50%, #3A86FF); box-shadow: 0 0 26px -6px rgba(230,57,70,.8)"
          : "background: rgba(248,249,250,.1)",
      pick: () => this.setState({ sel: k }),
    }));
    const selKey = f[7];
    const pinned = !!selKey && pins.includes(selKey);
    return {
      root: m ? "wv" : "wv rm",
      locked: reallyLocked || s.lock,
      unlocked: !reallyLocked && !s.lock && !noChars,
      noChars: noChars && !s.lock,
      canPreview: !reallyLocked,
      rated: Math.min(rated, 5),
      ratedPct: Math.min(100, Math.round((rated / 5) * 100)) + "%",
      count: noChars ? 0 : data.length,
      lockBtn: s.lock ? "Show unlocked" : "Preview locked state",
      lockP: String(s.lock),
      toggleLock: () => this.setState({ lock: !s.lock }),
      feat,
      figs,
      pinL: pinned ? "Unpin from dashboard" : pins.length >= 3 ? "Pin (replaces oldest pin)" : "Pin to dashboard",
      pinP: String(pinned),
      pin: () => selKey && this.props.onPin?.(selKey, !pinned),
      rx: m ? s.rx : 0,
      ry: m ? s.ry : 0,
      hx: s.hx,
      hy: s.hy,
      ha: 110 + Math.round(s.ry * 3),
      move: (e) => {
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width,
          y = (e.clientY - r.top) / r.height;
        this.setState({
          ry: (x - 0.5) * 26,
          rx: (0.5 - y) * 26,
          hx: Math.round(x * 100),
          hy: Math.round(y * 100),
        });
      },
      leave: () => this.setState({ rx: 0, ry: 0, hx: 30, hy: 20 }),
    };
  }
}

export default function HallScreen() {
  const { data: entries = [], isLoading } = useEntries();
  const [order, setOrder] = useState("love");
  const [adding, setAdding] = useState(false);
  const [addId, setAddId] = useState("");
  const hall = useMemo(() => {
    const list = hallCharacters(entries);
    if (order === "titles") list.sort((a, b) => b.titles.length - a.titles.length || b.score - a.score);
    if (order === "az") list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [entries, order]);
  const H = useMemo(() => {
    const rated = entries.filter((e) => e.rating != null);
    const chars = hall.slice(0, 48).map((h) => ({
      key: h.key,
      name: h.name,
      title: h.titles.length > 1 ? `${h.titles[0]!.title} +${h.titles.length - 1}` : h.titles[0]?.title ?? "",
      cat: h.titles[0]?.category ?? "",
      r: h.love != null ? fmtRating(h.love) : "—",
      why:
        h.love != null
          ? `love them ${fmtRating(h.love)}/10 — they're in ${h.titles.map((t) => t.title).slice(0, 3).join(", ")}${h.titles.length > 3 ? "…" : ""}`
          : `picked them in ${h.titles.map((t) => t.title).slice(0, 3).join(", ")} — set a love score below to rank them properly`,
      img: h.img,
      entryId: h.titles[0]?.id ?? null,
    }));
    return { rated: rated.length, chars };
  }, [entries, hall]);
  const { prefs, save: savePrefs } = usePrefs();
  const pins = prefs.hallPins ?? [];
  const onPin = (key: string, on: boolean) => {
    const next = on ? [...pins.filter((k) => k !== key), key].slice(-3) : pins.filter((k) => k !== key);
    savePrefs.mutate({ hallPins: next });
    toast.success(on ? "Pinned to your dashboard showcase" : "Unpinned");
  };
  const V = useDC(Logic, { rated: isLoading ? 5 : H.rated, chars: H.chars, pins, onPin });
  const featChar = hall.find((h) => h.name === V.feat?.name);
  const addEntry = entries.find((e) => e.id === addId);
  return (
    <>
      <div
        className={"s-hall " + V.root}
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
          <Link className="on" to="/hall" aria-current="page">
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
                Your collection · 6 figures
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "40px", fontWeight: "700" }}>
                Hall of Characters
              </h1>
            </div>{" "}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              {" "}
              <label
                className="fl"
                style={{ flexDirection: "row", alignItems: "center", gap: "8px" }}
              >
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Order
                </span>
                <select className="inp" style={{ width: "180px" }} value={order} onChange={(e) => setOrder(e.target.value)}>
                  <option value="love">Character love</option>
                  <option value="titles">Most titles</option>
                  <option value="az">A–Z</option>
                </select>
              </label>{" "}
              <button className="btn btn-p" onClick={() => setAdding(!adding)} aria-expanded={adding}>
                {adding ? "Close" : "＋ Add a character"}
              </button>
              {V.canPreview ? (
                <button className="btn btn-g" onClick={V.toggleLock} aria-pressed={V.lockP}>
                  {V.lockBtn}
                </button>
              ) : null}{" "}
            </div>{" "}
          </header>{" "}
          {adding ? (
            <section className="glass wv-checkin" aria-label="Add a character">
              <span className="lbl" style={{ color: "#D4AF37" }}>
                ＋ Add a character
              </span>
              <label className="fl">
                Which title are they from?
                <select className="inp" value={addId} onChange={(e) => setAddId(e.target.value)}>
                  <option value="">Choose from your library…</option>
                  {[...entries]
                    .filter((e) => e.source !== "manual" && e.external_id)
                    .sort((a, b) => a.title.localeCompare(b.title))
                    .map((e) => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                        {e.year ? ` (${e.year})` : ""}
                      </option>
                    ))}
                </select>
              </label>
              {addEntry ? (
                <CastPicker key={addEntry.id} entry={addEntry} entries={entries} onDone={() => setAddId("")} />
              ) : null}
            </section>
          ) : null}
          {!V.locked ? <CharacterCheckIn entries={entries} /> : null}
          {V.noChars ? (
            <div className="wv-empty">
              <b className="cz" style={{ fontSize: "22px", color: "#F8F9FA" }}>
                Your Hall is unlocked
              </b>
              <span>Now pick favourite characters while rating (Full entry → Favourite character) and they'll appear here.</span>
              <Link to="/library" className="btn btn-p">
                Open your library
              </Link>
            </div>
          ) : null}
          {V.unlocked ? (
            <>
              {" "}
              <section
                style={{
                  position: "relative",
                  borderRadius: "28px",
                  overflow: "hidden",
                  padding: "40px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "48px",
                  alignItems: "center",
                  background:
                    "radial-gradient(45% 60% at 30% 55%, rgba(29,78,216,.32), transparent 70%), radial-gradient(40% 45% at 30% 85%, rgba(193,18,31,.38), transparent 70%), #12131A",
                  border: "1px solid rgba(248,249,250,.06)",
                }}
              >
                {" "}
                <div
                  style={{
                    flex: "1 1 420px",
                    position: "relative",
                    height: "600px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    paddingTop: "20px",
                  }}
                >
                  {" "}
                  <div
                    className="em"
                    style={{ left: "38%", top: "520px" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    className="em b"
                    style={{ left: "48%", top: "530px", animationDelay: "-1.2s" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    className="em"
                    style={{ left: "58%", top: "520px", animationDelay: "-2.4s" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    className="em"
                    style={{ left: "31%", top: "535px", animationDelay: "-3.1s" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    className="em b"
                    style={{ left: "66%", top: "528px", animationDelay: "-.6s" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    className="em"
                    style={{ left: "53%", top: "540px", animationDelay: "-1.8s" }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div className="float" style={{ perspective: "1000px", zIndex: "2" }}>
                    {" "}
                    <div
                      className="tilt"
                      onPointerMove={V.move}
                      onPointerLeave={V.leave}
                      role="img"
                      aria-label={`${V.feat.name} figure card from ${V.feat.title}`}
                      style={{
                        width: "300px",
                        height: "450px",
                        borderRadius: "24px",
                        padding: "2px",
                        background: "linear-gradient(135deg, #E63946, #0A0A0F 50%, #3A86FF)",
                        boxShadow:
                          "0 40px 80px -24px rgba(230,57,70,.6), 0 0 50px -10px rgba(58,134,255,.6)",
                        transform: `rotateX(${V.rx}deg) rotateY(${V.ry}deg)`,
                      }}
                    >
                      {" "}
                      <div
                        style={{
                          position: "relative",
                          height: "100%",
                          borderRadius: "22px",
                          background: "#12131A",
                          padding: "16px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "12px",
                          overflow: "hidden",
                        }}
                      >
                        {" "}
                        <div
                          className="holo"
                          style={{
                            background: `radial-gradient(circle at ${V.hx}% ${V.hy}%, rgba(255,255,255,.28), transparent 40%), linear-gradient(${V.ha}deg, transparent 20%, rgba(230,57,70,.22) 40%, rgba(212,175,55,.18) 50%, rgba(58,134,255,.24) 60%, transparent 80%)`,
                          }}
                          aria-hidden="true"
                        ></div>{" "}
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                          }}
                        >
                          <span
                            className="badge"
                            style={{
                              background: "rgba(212,175,55,.15)",
                              color: "#D4AF37",
                              border: "1px solid rgba(212,175,55,.5)",
                            }}
                          >
                            {V.feat.tier}
                          </span>
                          <span className="lbl" style={{ fontSize: "10px" }}>
                            {V.feat.cat}
                          </span>
                        </div>{" "}
                        <div className="phf" style={{ flex: "1" }}>
                          {V.feat.img ? <img className="wv-img" src={V.feat.img} alt="" /> : null}
                          {V.feat.img ? null : (
                            <span className="lbl" style={{ fontSize: "11px", lineHeight: "1.7" }}>
                              NO IMAGE
                              <br />
                              {V.feat.name} — {V.feat.title}
                            </span>
                          )}
                        </div>{" "}
                        <div>
                          <p className="bo" style={{ margin: "0", fontSize: "22px" }}>
                            {V.feat.upper}
                          </p>
                          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#A8B2C1" }}>
                            {V.feat.title} · {V.feat.score}
                          </p>
                        </div>{" "}
                      </div>{" "}
                    </div>{" "}
                  </div>{" "}
                  <div
                    className="ped"
                    style={{
                      position: "absolute",
                      top: "500px",
                      width: "320px",
                      height: "70px",
                      borderRadius: "50%",
                      background:
                        "radial-gradient(ellipse at center, rgba(230,57,70,.6), rgba(29,78,216,.35) 45%, transparent 70%)",
                      filter: "blur(4px)",
                    }}
                    aria-hidden="true"
                  ></div>{" "}
                  <div
                    style={{
                      position: "absolute",
                      top: "520px",
                      width: "250px",
                      height: "26px",
                      borderRadius: "50%",
                      border: "1px solid rgba(248,249,250,.25)",
                      background: "linear-gradient(180deg, #1B1D27, #0A0A0F)",
                      boxShadow: "0 0 34px rgba(58,134,255,.45)",
                    }}
                    aria-hidden="true"
                  ></div>{" "}
                  <p
                    className="lbl"
                    style={{ position: "absolute", top: "566px", margin: "0", fontSize: "10px" }}
                  >
                    Move your mouse over the card to tilt
                  </p>{" "}
                </div>{" "}
                <div
                  style={{
                    flex: "1 1 340px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                    position: "relative",
                    zIndex: "2",
                  }}
                >
                  {" "}
                  <span className="lbl" style={{ color: "#3A86FF" }}>
                    Featured figure
                  </span>{" "}
                  <h2
                    className="cz"
                    style={{ margin: "0", fontSize: "40px", fontWeight: "700", lineHeight: "1.1" }}
                  >
                    {V.feat.name}
                  </h2>{" "}
                  <p style={{ margin: "0", fontSize: "16px", color: "#C9D1DC", lineHeight: "1.6" }}>
                    From <b>{V.feat.title}</b>. Summoned because you {V.feat.why}.
                  </p>{" "}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                      gap: "12px",
                    }}
                  >
                    {" "}
                    <div className="glass" style={{ padding: "14px" }}>
                      <span className="lbl" style={{ fontSize: "9px" }}>
                        Character love
                      </span>
                      <p
                        className="bo"
                        style={{ margin: "4px 0 0", fontSize: "24px", color: "#D4AF37" }}
                      >
                        {V.feat.r}
                      </p>
                    </div>{" "}
                    <div className="glass" style={{ padding: "14px" }}>
                      <span className="lbl" style={{ fontSize: "9px" }}>
                        Hall rank
                      </span>
                      <p className="bo" style={{ margin: "4px 0 0", fontSize: "24px" }}>
                        #{V.feat.rank}
                      </p>
                    </div>{" "}
                    <div className="glass" style={{ padding: "14px" }}>
                      <span className="lbl" style={{ fontSize: "9px" }}>
                        Category
                      </span>
                      <p className="bo" style={{ margin: "4px 0 0", fontSize: "18px" }}>
                        {V.feat.cat}
                      </p>
                    </div>{" "}
                  </div>{" "}
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button className="btn btn-p" onClick={V.pin} aria-pressed={V.pinP}>
                      {V.pinL}
                    </button>
                    <Link to="/title" search={{ id: V.feat.entryId ?? undefined }} className="btn btn-g">
                      Open title
                    </Link>
                  </div>{" "}
                  <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                    Character images come from AniList (anime) and TMDB (live-action shows the actor).
                  </span>
                  {featChar ? <LoveEditor character={featChar} entries={entries} /> : null}{" "}
                </div>{" "}
              </section>{" "}
              <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {" "}
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <h2 className="lbl" style={{ margin: "0" }}>
                    Collected · {V.count}
                  </h2>
                </div>{" "}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))",
                    gap: "16px",
                  }}
                >
                  {" "}
                  {(V.figs || []).map((f, __i5) => (
                    <Fragment key={__i5}>
                      {" "}
                      <button
                        className="mini st"
                        onClick={f.pick}
                        aria-pressed={f.p}
                        style={{ ...cssStr(f.style), animationDelay: f.d }}
                      >
                        {" "}
                        <span
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "8px",
                            borderRadius: "14px",
                            background: "#12131A",
                            padding: "8px",
                            height: "100%",
                          }}
                        >
                          {" "}
                          <span className="phf" style={{ height: "170px", padding: "4px" }}>
                            {f.img ? <img className="wv-img" src={f.img} alt="" loading="lazy" /> : null}
                            {f.img ? null : (
                              <span className="lbl" style={{ fontSize: "8px", lineHeight: "1.6" }}>
                                IMG
                                <br />
                                {f.name}
                              </span>
                            )}
                          </span>{" "}
                          <span
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: "6px",
                            }}
                          >
                            <span className="bo" style={{ fontSize: "12px", lineHeight: "1.3" }}>
                              {f.upper}
                            </span>
                            <span className="lbl" style={{ fontSize: "8px", color: "#D4AF37" }}>
                              {f.pinMark}
                            </span>
                          </span>{" "}
                          <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{f.title}</span>{" "}
                        </span>{" "}
                      </button>{" "}
                    </Fragment>
                  ))}{" "}
                </div>{" "}
              </section>{" "}
            </>
          ) : null}{" "}
          {V.locked ? (
            <>
              {" "}
              <section
                className="glass"
                style={{
                  padding: "56px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "48px",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {" "}
                <div style={{ display: "flex", gap: "16px", alignItems: "flex-end" }}>
                  {" "}
                  <div
                    style={{
                      width: "120px",
                      height: "190px",
                      borderRadius: "16px",
                      border: "1px dashed rgba(248,249,250,.25)",
                      background: "#12131A",
                      opacity: ".5",
                    }}
                  ></div>{" "}
                  <div
                    className="float"
                    style={{
                      width: "200px",
                      height: "300px",
                      borderRadius: "20px",
                      border: "1px dashed rgba(248,249,250,.35)",
                      background: "linear-gradient(180deg, #1B1D27, #0A0A0F)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      boxShadow: "0 0 50px -10px rgba(230,57,70,.5)",
                    }}
                  >
                    <svg
                      width="54"
                      height="54"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#A8B2C1"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <rect x="5" y="11" width="14" height="10" rx="2"></rect>
                      <path d="M8 11V8a4 4 0 0 1 8 0v3"></path>
                    </svg>
                  </div>{" "}
                  <div
                    style={{
                      width: "120px",
                      height: "190px",
                      borderRadius: "16px",
                      border: "1px dashed rgba(248,249,250,.25)",
                      background: "#12131A",
                      opacity: ".5",
                    }}
                  ></div>{" "}
                </div>{" "}
                <div
                  style={{
                    flex: "0 1 420px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "18px",
                  }}
                >
                  {" "}
                  <h2
                    className="cz"
                    style={{ margin: "0", fontSize: "30px", fontWeight: "700", lineHeight: "1.3" }}
                  >
                    Rate 5 titles to summon your characters
                  </h2>{" "}
                  <p
                    style={{ margin: "0", fontSize: "16px", color: "#A8B2C1", lineHeight: "1.55" }}
                  >
                    Your figure cards are built from the favourite characters you pick while rating.
                  </p>{" "}
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span className="lbl" style={{ fontSize: "10px" }}>
                      Progress
                    </span>
                    <span className="bo" style={{ fontSize: "15px" }}>
                      {V.rated} / 5 rated
                    </span>
                  </div>{" "}
                  <div
                    style={{
                      height: "10px",
                      borderRadius: "10px",
                      background: "#1B1D27",
                      overflow: "hidden",
                    }}
                    role="progressbar"
                    aria-valuemin="0"
                    aria-valuemax="5"
                    aria-valuenow={V.rated}
                    aria-label="Titles rated"
                  >
                    <div
                      style={{
                        width: V.ratedPct,
                        height: "100%",
                        background: "linear-gradient(90deg, #C1121F, #3A86FF)",
                      }}
                    ></div>
                  </div>{" "}
                  <Link to="/add" className="btn btn-p">
                    Rate a title
                  </Link>{" "}
                </div>{" "}
              </section>{" "}
            </>
          ) : null}{" "}
        </main>{" "}
      </div>
    </>
  );
}
