// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useEntries, fmtRating, accentFor, metaLine } from "@/lib/entries";
import { FriendRequestBadge, useFriends, useFriendEntries, useFriendActions, useMyInvites, inviteLink, tasteMatch, watchTogether, topGenres } from "@/lib/social";
import { DCLogic, useDC, cssStr } from "./dc";
import "./friends.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { sel: 0 };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const all = (this.props.friends as any[]) ?? [];
    const mc = (x) => (x == null ? "#A8B2C1" : x >= 80 ? "#E63946" : x >= 65 ? "#8FB6FF" : "#A8B2C1");
    const selIdx = Math.max(0, Math.min(s.sel, all.length - 1));
    const friends = all.map((f, k) => ({
      n: f.n,
      i: f.i,
      bg: f.bg,
      match: f.match ?? "—",
      mc: mc(f.match),
      top: f.private ? "Private library" : f.genres.slice(0, 2).join(" · ") || "No shared titles yet",
      cls: k === selIdx ? "fr on" : "fr",
      p: String(k === selIdx),
      pick: () => this.setState({ sel: k }),
    }));
    const f = all[selIdx] ?? {
      n: "Add your first friend",
      i: "+",
      bg: "linear-gradient(135deg,#C1121F,#1D4ED8)",
      count: 0,
      match: null,
      shared: 0,
      genres: [],
      both: [],
      together: [],
      top5: [],
      private: false,
      empty: true,
    };
    const sel = {
      n: f.n,
      short: f.empty ? "Friend" : f.n.split(" ")[0],
      i: f.i,
      bg: f.bg,
      count: f.count,
      visLine: f.empty
        ? "Search a username above and send a request"
        : f.private
          ? "Their library is private — they can switch to Friends only in Settings"
          : "Library shared with you",
      match: f.match ?? "—",
      shared: f.shared,
      genres: f.genres,
      both: f.both,
      together: f.together,
      top5: f.top5,
      canRemove: !f.empty,
      uid: f.empty ? null : f.uid,
      private: !!f.private,
      remove: () => (this.props.remove as any)?.(f.id, f.n),
    };
    const reqs = ((this.props.reqs as any[]) ?? []).map((q) => ({
      n: q.n,
      i: q.i,
      bg: q.bg,
      m: q.sub,
      ok: () => (this.props.accept as any)?.(q.id, q.n),
      no: () => (this.props.decline as any)?.(q.id),
    }));
    return {
      root: m ? "wv" : "wv rm",
      friends,
      sel,
      reqs,
      hasReq: reqs.length > 0,
      reqCount: reqs.length,
      friendCount: all.length,
    };
  }
}

const AV = [
  "linear-gradient(135deg,#C1121F,#1D4ED8)",
  "linear-gradient(135deg,#E63946,#D4AF37)",
  "linear-gradient(135deg,#1D4ED8,#3A86FF)",
  "linear-gradient(135deg,#C1121F,#E63946)",
  "linear-gradient(135deg,#1D4ED8,#D4AF37)",
];

export default function FriendsScreen() {
  const { data: mine = [] } = useEntries();
  const { data: rows = [], isLoading } = useFriends();
  const accepted = rows.filter((r) => r.status === "accepted");
  const { data: theirs = [] } = useFriendEntries(accepted);
  const { send, accept, remove } = useFriendActions();
  const [q, setQ] = useState("");
  const invites = useMyInvites();
  const [redeemCode, setRedeemCode] = useState("");
  const copy = (text: string, msg: string) =>
    navigator.clipboard?.writeText(text).then(
      () => toast.success(msg),
      () => toast.info(text),
    );
  async function newInvite() {
    try {
      const code = await invites.create.mutateAsync();
      copy(inviteLink(code), `Invite link for ${code} copied — send it to a friend`);
    } catch (e) {
      toast.error(e?.message ?? "Couldn't create an invite");
    }
  }
  async function onRedeem() {
    if (!redeemCode.trim()) return toast.error("Type the invite code first.");
    try {
      const who = await invites.redeem.mutateAsync(redeemCode);
      setRedeemCode("");
      toast.success(`You and ${who} are now friends!`);
    } catch (e) {
      toast.error(e?.message ?? "Couldn't use that code");
    }
  }
  const openCodes = (invites.list.data ?? []).filter((c) => !c.used_by && !c.revoked);

  const friends = useMemo(
    () =>
      accepted.map((r, k) => {
        const list = theirs.filter((e) => e.user_id === r.otherId);
        const tm = tasteMatch(mine, list);
        return {
          id: r.id,
          uid: r.otherId,
          n: r.name,
          i: (r.name[0] ?? "?").toUpperCase(),
          bg: AV[k % AV.length],
          count: list.length,
          private: r.visibility !== "friends",
          match: tm.score,
          shared: tm.pairs.length,
          genres: topGenres(list, 3),
          both: tm.pairs.slice(0, 8).map((p) => ({ t: p.title, you: fmtRating(p.you), them: fmtRating(p.them) })),
          together: watchTogether(mine, list).map((e) => ({ t: e.title, m: metaLine(e), c: accentFor(e.title), img: e.poster_url })),
          top5: [...list]
            .filter((e) => e.rating != null)
            .sort((a, b) => Number(b.rating) - Number(a.rating))
            .slice(0, 5)
            .map((e) => ({ t: e.title, r: fmtRating(e.rating), c: accentFor(e.title), img: e.poster_url })),
        };
      }),
    [accepted, theirs, mine],
  );
  const incoming = rows
    .filter((r) => r.status === "pending" && r.incoming)
    .map((r, k) => ({ id: r.id, n: r.name, i: (r.name[0] ?? "?").toUpperCase(), bg: AV[(k + 3) % AV.length], sub: r.username ? `@${r.username}` : "wants to connect" }));
  const outgoing = rows.filter((r) => r.status === "pending" && !r.incoming);

  async function onSend() {
    try {
      const who = await send.mutateAsync(q);
      setQ("");
      toast.success(`Request sent to ${who}`);
    } catch (e) {
      toast.error(e?.message ?? "Couldn't send the request");
    }
  }
  const V = useDC(Logic, {
    friends,
    reqs: incoming,
    accept: (id, n) =>
      accept.mutate(id, { onSuccess: () => toast.success(`You and ${n} are now friends`), onError: (e) => toast.error(e.message) }),
    decline: (id) => remove.mutate(id, { onSuccess: () => toast("Request declined"), onError: (e) => toast.error(e.message) }),
    remove: (id, n) => remove.mutate(id, { onSuccess: () => toast(`Removed ${n} from friends`), onError: (e) => toast.error(e.message) }),
  });
  return (
    <>
      <div
        className={"s-friends " + V.root}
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
          <Link className="on" to="/friends" aria-current="page">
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
              <span className="lbl" style={{ color: "#3A86FF" }}>
                Sharing only when you both agree
              </span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
                Friends
              </h1>

            </div>{" "}
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
              {outgoing.length ? (
                <span className="badge" style={{ background: "rgba(248,249,250,.06)", color: "#A8B2C1" }}>
                  {outgoing.length} request{outgoing.length === 1 ? "" : "s"} pending
                </span>
              ) : null}
              <label style={{ width: "280px", maxWidth: "100%" }}>
                <span className="lbl" style={{ position: "absolute", left: "-9999px" }}>
                  Find a member
                </span>
                <input
                  className="inp"
                  placeholder="Friend's username or email"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && onSend()}
                />
              </label>
              <button className={"btn btn-p" + (send.isPending ? " wv-busy" : "")} onClick={onSend}>
                {send.isPending ? "Sending…" : "Send request"}
              </button>
            </div>{" "}
          </header>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
            {" "}
            <aside
              style={{
                flex: "1 1 300px",
                maxWidth: "360px",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {" "}
              <section className="glass" style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <h2 className="lbl" style={{ margin: "0", color: "#D4AF37" }}>
                  Invite friends
                </h2>
                <p style={{ margin: "0", fontSize: "13px", color: "#A8B2C1", lineHeight: "1.5" }}>
                  Each code works once. Whoever signs up with it becomes your friend automatically.
                </p>
                <button className={"btn btn-p" + (invites.create.isPending ? " wv-busy" : "")} onClick={newInvite}>
                  ＋ New invite link
                </button>
                {openCodes.map((c) => (
                  <div
                    key={c.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      padding: "10px 12px",
                      borderRadius: "12px",
                      background: "#12131A",
                      border: "1px solid rgba(212,175,55,.35)",
                    }}
                  >
                    <b className="bo" style={{ flex: "1", fontSize: "13px", letterSpacing: ".12em", fontWeight: "400" }}>
                      {c.code}
                    </b>
                    <button className="mini" onClick={() => copy(inviteLink(c.code), "Invite link copied")}>
                      Copy link
                    </button>
                    <button
                      className="mini"
                      aria-label={`Revoke ${c.code}`}
                      onClick={() => invites.revoke.mutate(c.id, { onSuccess: () => toast("Invite revoked") })}
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <div style={{ height: "1px", background: "rgba(248,249,250,.08)" }}></div>
                <label className="lbl" style={{ fontSize: "10px" }} htmlFor="redeem-code">
                  Got a friend's code?
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    id="redeem-code"
                    className="inp"
                    placeholder="WV-XXXX-XXX"
                    value={redeemCode}
                    onChange={(e) => setRedeemCode(e.target.value.toUpperCase())}
                    onKeyDown={(e) => e.key === "Enter" && onRedeem()}
                    style={{ fontFamily: "'Black Ops One', Impact, sans-serif", letterSpacing: ".1em" }}
                  />
                  <button className="mini ok" onClick={onRedeem}>
                    Use
                  </button>
                </div>
              </section>
              {V.hasReq ? (
                <>
                  {" "}
                  <section
                    className="glass"
                    style={{
                      padding: "18px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "12px",
                    }}
                  >
                    {" "}
                    <h2 className="lbl" style={{ margin: "0", color: "#E63946" }}>
                      Requests · {V.reqCount}
                    </h2>{" "}
                    {(V.reqs || []).map((q, __i6) => (
                      <Fragment key={__i6}>
                        {" "}
                        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                          {" "}
                          <span className="av" style={{ background: q.bg }}>
                            {q.i}
                          </span>{" "}
                          <span
                            style={{
                              flex: "1",
                              display: "flex",
                              flexDirection: "column",
                              gap: "2px",
                            }}
                          >
                            <b style={{ fontSize: "15px" }}>{q.n}</b>
                            <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                              {q.m} titles logged
                            </span>
                          </span>{" "}
                          <button className="mini ok" onClick={q.ok}>
                            Accept
                          </button>
                          <button className="mini" onClick={q.no} aria-label={`Decline ${q.n}`}>
                            ✕
                          </button>{" "}
                        </div>{" "}
                      </Fragment>
                    ))}{" "}
                  </section>{" "}
                </>
              ) : null}{" "}
              <section
                className="glass"
                style={{ padding: "12px", display: "flex", flexDirection: "column", gap: "4px" }}
              >
                {" "}
                <h2 className="lbl" style={{ margin: "6px 8px 8px" }}>
                  Your friends · {V.friendCount}
                </h2>{" "}
                {(V.friends || []).map((f, __i5) => (
                  <Fragment key={__i5}>
                    {" "}
                    <button className={f.cls} onClick={f.pick} aria-pressed={f.p}>
                      {" "}
                      <span className="av" style={{ background: f.bg }}>
                        {f.i}
                      </span>{" "}
                      <span
                        style={{ flex: "1", display: "flex", flexDirection: "column", gap: "2px" }}
                      >
                        <b style={{ fontSize: "15px" }}>{f.n}</b>
                        <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{f.top}</span>
                      </span>{" "}
                      <span className="bo" style={{ fontSize: "20px", color: f.mc }}>
                        {f.match}%
                      </span>{" "}
                    </button>{" "}
                  </Fragment>
                ))}{" "}
              </section>{" "}
            </aside>{" "}
            <section
              style={{
                flex: "999 1 520px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "20px",
              }}
            >
              {" "}
              <div
                className="glass"
                style={{
                  padding: "28px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "28px",
                  alignItems: "center",
                  background:
                    "radial-gradient(60% 100% at 90% 0%, rgba(29,78,216,.3), transparent 70%), radial-gradient(50% 100% at 0% 100%, rgba(193,18,31,.3), transparent 70%), rgba(27,29,39,.6)",
                }}
              >
                {" "}
                <span
                  className="av"
                  style={{ width: "88px", height: "88px", fontSize: "32px", background: V.sel.bg }}
                >
                  {V.sel.i}
                </span>{" "}
                <div
                  style={{
                    flex: "1 1 260px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  {" "}
                  <h2 className="cz" style={{ margin: "0", fontSize: "32px", fontWeight: "700" }}>
                    {V.sel.n}
                  </h2>{" "}
                  <span style={{ fontSize: "14px", color: "#A8B2C1" }}>
                    {V.sel.count} shared title{V.sel.count === 1 ? "" : "s"} · {V.sel.visLine}
                  </span>
                  {V.sel.uid && !V.sel.private ? (
                    <Link
                      to="/friend"
                      search={{ id: V.sel.uid }}
                      className="btn btn-p"
                      style={{ alignSelf: "flex-start", marginTop: "6px", minHeight: "40px", fontSize: "14px" }}
                    >
                      View {V.sel.short}'s library & top characters →
                    </Link>
                  ) : null}
                  {V.sel.canRemove ? (
                    <button
                      className="mini"
                      onClick={V.sel.remove}
                      style={{ alignSelf: "flex-start", marginTop: "4px", font: "600 12px Inter, sans-serif", minHeight: "32px", padding: "0 10px", borderRadius: "8px", border: "1px solid rgba(248,249,250,.16)", background: "transparent", color: "#A8B2C1", cursor: "pointer" }}
                    >
                      Remove friend
                    </button>
                  ) : null}{" "}
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
                    {(V.sel.genres || []).map((g, __i7) => (
                      <Fragment key={__i7}>
                        <span className="chip" style={{ cursor: "default" }}>
                          {g}
                        </span>
                      </Fragment>
                    ))}
                  </div>{" "}
                </div>{" "}
                <div
                  style={{
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    gap: "2px",
                  }}
                >
                  {" "}
                  <span className="lbl" style={{ fontSize: "10px" }}>
                    Taste match
                  </span>{" "}
                  <span
                    className="bo"
                    style={{
                      fontSize: "56px",
                      lineHeight: "1",
                      background: "linear-gradient(90deg, #E63946, #3A86FF)",
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                    }}
                  >
                    {V.sel.match}
                    {V.sel.match === "—" ? "" : "%"}
                  </span>{" "}
                  <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                    from {V.sel.shared} titles you both rated
                  </span>{" "}
                </div>{" "}
              </div>{" "}
              <div
                style={{ display: "flex", flexWrap: "wrap", gap: "20px", alignItems: "stretch" }}
              >
                {" "}
                <section
                  className="glass"
                  style={{
                    flex: "1 1 320px",
                    padding: "22px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  {" "}
                  <h2 className="lbl" style={{ margin: "0" }}>
                    Rated by both of you
                  </h2>{" "}
                  {(V.sel.both || []).map((b, __i6) => (
                    <Fragment key={__i6}>
                      {" "}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                          fontSize: "15px",
                        }}
                      >
                        <span style={{ flex: "1" }}>{b.t}</span>
                        <span
                          className="bo"
                          style={{ color: "#E63946", minWidth: "44px", textAlign: "right" }}
                        >
                          {b.you}
                        </span>
                        <span
                          className="bo"
                          style={{ color: "#3A86FF", minWidth: "44px", textAlign: "right" }}
                        >
                          {b.them}
                        </span>
                      </div>{" "}
                    </Fragment>
                  ))}{" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "flex-end",
                      gap: "16px",
                      fontSize: "12px",
                      color: "#A8B2C1",
                    }}
                  >
                    <span>
                      <span style={{ color: "#E63946" }}>●</span> You
                    </span>
                    <span>
                      <span style={{ color: "#3A86FF" }}>●</span> {V.sel.short}
                    </span>
                  </div>{" "}
                </section>{" "}
                <section
                  className="glass"
                  style={{
                    flex: "1 1 320px",
                    padding: "22px",
                    display: "flex",
                    flexDirection: "column",
                    gap: "14px",
                  }}
                >
                  {" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <h2 className="lbl" style={{ margin: "0" }}>
                      Watch together
                    </h2>
                    <span
                      className="badge"
                      style={{ background: "rgba(212,175,55,.15)", color: "#D4AF37" }}
                    >
                      Both plan to watch
                    </span>
                  </div>{" "}
                  {(V.sel.together || []).map((t, __i6) => (
                    <Fragment key={__i6}>
                      {" "}
                      <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                        <span
                          className="poster"
                          style={{
                            width: "44px",
                            flex: "none",
                            background: `linear-gradient(165deg, ${t.c}, #0A0A0F 80%)`,
                          }}
                        >
                          {t.img ? <img className="wv-img" src={t.img} alt="" loading="lazy" /> : null}
                        </span>
                        <span
                          style={{
                            flex: "1",
                            display: "flex",
                            flexDirection: "column",
                            gap: "2px",
                          }}
                        >
                          <b style={{ fontSize: "15px" }}>{t.t}</b>
                          <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{t.m}</span>
                        </span>
                      </div>{" "}
                    </Fragment>
                  ))}{" "}
                </section>{" "}
              </div>{" "}
              <section
                className="glass"
                style={{ padding: "22px", display: "flex", flexDirection: "column", gap: "14px" }}
              >
                {" "}
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                >
                  <h2 className="lbl" style={{ margin: "0" }}>
                    {V.sel.short}'s top rated
                  </h2>
                  <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                    Hidden entries never appear here
                  </span>
                </div>{" "}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                    gap: "16px",
                  }}
                >
                  {" "}
                  {(V.sel.top5 || []).map((t, __i6) => (
                    <Fragment key={__i6}>
                      {" "}
                      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                        <div
                          className="poster hv"
                          style={{ background: `linear-gradient(165deg, ${t.c}, #0A0A0F 80%)` }}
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
                        </div>
                        <b style={{ fontSize: "13px" }}>{t.t}</b>
                      </div>{" "}
                    </Fragment>
                  ))}{" "}
                </div>{" "}
              </section>{" "}
            </section>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
