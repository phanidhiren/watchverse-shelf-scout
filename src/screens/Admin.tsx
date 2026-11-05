// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment } from "react";
import { Link } from "@tanstack/react-router";
import { DCLogic, useDC, cssStr } from "./dc";
import "./admin.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = {
      sel: 1,
      confirm: false,
      users: [
        {
          name: "Phani",
          i: "P",
          c: "#12131A",
          role: "Owner",
          status: "Active",
          n: 47,
          priv: "Friends only",
          last: "Now",
          email: "owner@sample",
          joined: "Nov 2026",
          inv: "—",
          hidden: 2,
          fr: 3,
        },
        {
          name: "Aarav (sample)",
          i: "A",
          c: "#1D4ED8",
          role: "Member",
          status: "Active",
          n: 52,
          priv: "Friends only",
          last: "2 h ago",
          email: "aarav@sample",
          joined: "Nov 2026",
          inv: "WV-A1RV",
          hidden: 4,
          fr: 2,
        },
        {
          name: "Meera (sample)",
          i: "M",
          c: "#C1121F",
          role: "Member",
          status: "Active",
          n: 38,
          priv: "Friends only",
          last: "Yesterday",
          email: "meera@sample",
          joined: "Nov 2026",
          inv: "WV-M33R",
          hidden: 1,
          fr: 2,
        },
        {
          name: "Kiran (sample)",
          i: "K",
          c: "#3a3e4d",
          role: "Member",
          status: "Active",
          n: 41,
          priv: "Private",
          last: "3 days ago",
          email: "kiran@sample",
          joined: "Nov 2026",
          inv: "WV-K1RN",
          hidden: 41,
          fr: 1,
        },
        {
          name: "Sana (sample)",
          i: "S",
          c: "#6a3a8a",
          role: "Member",
          status: "Active",
          n: 24,
          priv: "Friends only",
          last: "Today",
          email: "sana@sample",
          joined: "Nov 2026",
          inv: "WV-S4NA",
          hidden: 0,
          fr: 0,
        },
        {
          name: "Rohit (sample)",
          i: "R",
          c: "#8a5a14",
          role: "Member",
          status: "Suspended",
          n: 12,
          priv: "Private",
          last: "2 weeks ago",
          email: "rohit@sample",
          joined: "Nov 2026",
          inv: "WV-R0HT",
          hidden: 3,
          fr: 0,
        },
      ],
      invites: [
        { code: "WV-7K2Q-SMPL", state: "Unused" },
        { code: "WV-9XPL-SMPL", state: "Unused" },
        { code: "WV-A1RV-SMPL", state: "Used", by: "Aarav" },
        { code: "WV-OLD1-SMPL", state: "Expired" },
      ],
    };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const ss = {
      Active:
        "background: rgba(58,134,255,.15); color: #8FB6FF; border: 1px solid rgba(58,134,255,.5)",
      Suspended: "background: rgba(193,18,31,.18); color: #FF9AA2; border: 1px solid #C1121F",
    };
    const users = s.users.map((u, k) =>
      Object.assign({}, u, {
        ss: ss[u.status],
        rc: k === s.sel ? "sel" : "",
        roleC: u.role === "Owner" ? "#D4AF37" : "#C9D1DC",
        pick: () => this.setState({ sel: k, confirm: false }),
      }),
    );
    const selIdx = Math.min(s.sel, users.length - 1);
    const sel0 = users[selIdx];
    const sel = Object.assign({}, sel0, {
      isOwner: sel0.role === "Owner",
      canAct: sel0.role !== "Owner",
    });
    const upd = (k, patch) => {
      const a = s.users.slice();
      a[k] = Object.assign({}, a[k], patch);
      return a;
    };
    const ist = {
      Unused: "background: rgba(58,134,255,.15); color: #8FB6FF",
      Used: "background: rgba(248,249,250,.08); color: #C9D1DC",
      Expired: "background: rgba(168,178,193,.08); color: #7D8796",
      Revoked: "background: rgba(193,18,31,.15); color: #FF9AA2",
    };
    const invites = s.invites.map((v, k) => ({
      code: v.code,
      state: v.state,
      ss: ist[v.state],
      note:
        v.state === "Used"
          ? "Used by " + v.by
          : v.state === "Unused"
            ? "Single use · expires in 14 days"
            : v.state === "Revoked"
              ? "Revoked by you"
              : "Expired unused",
      bc: v.state === "Unused" ? "rgba(58,134,255,.4)" : "rgba(248,249,250,.08)",
      canRevoke: v.state === "Unused",
      locked: v.state !== "Unused",
      revoke: () => {
        const a = s.invites.slice();
        a[k] = Object.assign({}, v, { state: "Revoked" });
        this.setState({ invites: a });
      },
    }));
    return {
      root: m ? "wv" : "wv rm",
      users,
      sel,
      invites,
      userCount: s.users.length,
      openInvites: s.invites.filter((v) => v.state === "Unused").length,
      newInvite: () => {
        const ch = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let c = "WV-";
        for (let i = 0; i < 4; i++) c += ch[Math.floor(Math.random() * ch.length)];
        this.setState({ invites: [{ code: c + "-SMPL", state: "Unused" }].concat(s.invites) });
      },
      suspendLabel: sel.status === "Suspended" ? "Reinstate" : "Suspend",
      suspend: () =>
        this.setState({
          users: upd(selIdx, { status: sel.status === "Suspended" ? "Active" : "Suspended" }),
        }),
      confirm: s.confirm,
      noConfirm: !s.confirm,
      askRemove: () => this.setState({ confirm: true }),
      cancel: () => this.setState({ confirm: false }),
      doRemove: () => {
        const a = s.users.filter((_, k) => k !== selIdx);
        this.setState({ users: a, sel: 0, confirm: false });
      },
    };
  }
}

export default function AdminScreen() {
  const V = useDC(Logic);
  return (
    <>
      <div
        className={"s-admin " + V.root}
        style={{
          minHeight: "max(100vh, 1360px)",
          background:
            "radial-gradient(60% 30% at 0% 0%, rgba(193,18,31,.22), transparent 70%), radial-gradient(60% 30% at 100% 0%, rgba(29,78,216,.22), transparent 70%), #0A0A0F",
        }}
      >
        {" "}
        <div className="grain" aria-hidden="true"></div>{" "}
        <div className="sweep" aria-hidden="true"></div>{" "}
        <div
          style={{
            maxWidth: "1360px",
            margin: "0 auto",
            padding: "32px 40px 48px",
            display: "flex",
            flexDirection: "column",
            gap: "28px",
            position: "relative",
            zIndex: "2",
          }}
        >
          {" "}
          <header
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "16px",
              justifyContent: "space-between",
              alignItems: "flex-end",
            }}
          >
            {" "}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {" "}
              <Link
                to="/dashboard"
                className="lbl"
                style={{ fontSize: "11px", color: "#8FB6FF", textDecoration: "none" }}
              >
                ‹ Back to Watchverse
              </Link>{" "}
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                {" "}
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"></path>
                </svg>{" "}
                <h1 className="cz" style={{ margin: "0", fontSize: "36px", fontWeight: "700" }}>
                  Owner Admin
                </h1>{" "}
              </div>{" "}
            </div>{" "}
            <span
              className="badge"
              style={{
                background: "rgba(212,175,55,.12)",
                color: "#D4AF37",
                border: "1px solid rgba(212,175,55,.5)",
                padding: "8px 12px",
              }}
            >
              Sample users · not real accounts
            </span>{" "}
          </header>{" "}
          <section
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "16px",
            }}
          >
            {" "}
            <div className="glass st" style={{ padding: "20px" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Accounts
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px" }}>
                {V.userCount}
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>invite-only</span>
            </div>{" "}
            <div className="glass st" style={{ padding: "20px", animationDelay: ".06s" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Active this week
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: "#3A86FF" }}>
                4
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>of {V.userCount}</span>
            </div>{" "}
            <div className="glass st" style={{ padding: "20px", animationDelay: ".12s" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Total entries
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px" }}>
                214
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>+19 this week</span>
            </div>{" "}
            <div className="glass st" style={{ padding: "20px", animationDelay: ".18s" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Open invites
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: "#E63946" }}>
                {V.openInvites}
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>unused codes</span>
            </div>{" "}
          </section>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "24px", alignItems: "flex-start" }}>
            {" "}
            <div
              style={{
                flex: "999 1 640px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
              }}
            >
              {" "}
              <section className="glass" style={{ padding: "0", overflow: "hidden" }}>
                {" "}
                <div
                  style={{
                    padding: "16px 18px",
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "12px",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid rgba(248,249,250,.06)",
                  }}
                >
                  {" "}
                  <h2 className="lbl" style={{ margin: "0" }}>
                    Users
                  </h2>{" "}
                  <label style={{ position: "relative", flex: "0 1 280px" }}>
                    <span
                      style={{
                        position: "absolute",
                        width: "1px",
                        height: "1px",
                        overflow: "hidden",
                      }}
                    >
                      Search users
                    </span>
                    <input
                      placeholder="Search users"
                      style={{
                        font: "400 14px Inter, sans-serif",
                        width: "100%",
                        minHeight: "44px",
                        padding: "0 14px",
                        borderRadius: "10px",
                        background: "#12131A",
                        border: "1px solid rgba(248,249,250,.14)",
                        color: "#F8F9FA",
                      }}
                    />
                  </label>{" "}
                </div>{" "}
                <div style={{ overflowX: "auto" }}>
                  {" "}
                  <table>
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Entries</th>
                        <th>Privacy</th>
                        <th>Last active</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(V.users || []).map((u, __i8) => (
                        <Fragment key={__i8}>
                          <tr className={u.rc}>
                            <td>
                              <button
                                className="rowbtn"
                                onClick={u.pick}
                                aria-label={`View ${u.name}`}
                              >
                                <span
                                  className="av"
                                  style={{
                                    width: "34px",
                                    height: "34px",
                                    background: u.c,
                                    fontSize: "13px",
                                  }}
                                >
                                  {u.i}
                                </span>
                                {u.name}
                              </button>
                            </td>
                            <td>
                              <span style={{ color: u.roleC }}>{u.role}</span>
                            </td>
                            <td>
                              <span className="badge" style={{ ...cssStr(u.ss) }}>
                                {u.status}
                              </span>
                            </td>
                            <td>
                              <span className="bo">{u.n}</span>
                            </td>
                            <td style={{ color: "#A8B2C1" }}>{u.priv}</td>
                            <td style={{ color: "#A8B2C1" }}>{u.last}</td>
                            <td>
                              <button
                                className="btn btn-g"
                                onClick={u.pick}
                                style={{ minHeight: "36px", fontSize: "12px", padding: "0 12px" }}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        </Fragment>
                      ))}
                    </tbody>
                  </table>{" "}
                </div>{" "}
              </section>{" "}
              <section
                className="glass"
                style={{ padding: "18px", display: "flex", flexDirection: "column", gap: "14px" }}
              >
                {" "}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}
                >
                  {" "}
                  <h2 className="lbl" style={{ margin: "0" }}>
                    Invite codes
                  </h2>{" "}
                  <button className="btn btn-p" onClick={V.newInvite}>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M12 5v14M5 12h14"></path>
                    </svg>
                    Generate invite
                  </button>{" "}
                </div>{" "}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))",
                    gap: "10px",
                  }}
                >
                  {" "}
                  {(V.invites || []).map((v, __i6) => (
                    <Fragment key={__i6}>
                      {" "}
                      <div
                        style={{
                          borderRadius: "12px",
                          background: "#12131A",
                          border: `1px solid ${v.bc}`,
                          padding: "12px 14px",
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        {" "}
                        <span style={{ flex: "1", minWidth: "0" }}>
                          <b
                            className="bo"
                            style={{
                              fontSize: "14px",
                              letterSpacing: ".14em",
                              display: "block",
                              fontWeight: "400",
                            }}
                          >
                            {v.code}
                          </b>
                          <span style={{ fontSize: "12px", color: "#A8B2C1" }}>{v.note}</span>
                        </span>{" "}
                        {v.canRevoke ? (
                          <>
                            <button
                              className="btn btn-g"
                              onClick={v.revoke}
                              style={{ minHeight: "36px", fontSize: "12px", padding: "0 10px" }}
                            >
                              Revoke
                            </button>
                          </>
                        ) : null}{" "}
                        {v.locked ? (
                          <>
                            <span className="badge" style={{ ...cssStr(v.ss) }}>
                              {v.state}
                            </span>
                          </>
                        ) : null}{" "}
                      </div>{" "}
                    </Fragment>
                  ))}{" "}
                </div>{" "}
              </section>{" "}
            </div>{" "}
            <aside
              className="glass st"
              style={{
                flex: "1 1 340px",
                padding: "22px",
                display: "flex",
                flexDirection: "column",
                gap: "18px",
              }}
              aria-label="User detail"
            >
              {" "}
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                {" "}
                <span
                  className="av"
                  style={{ width: "60px", height: "60px", background: V.sel.c, fontSize: "22px" }}
                >
                  {V.sel.i}
                </span>{" "}
                <div style={{ flex: "1" }}>
                  <h2 className="cz" style={{ margin: "0", fontSize: "22px" }}>
                    {V.sel.name}
                  </h2>
                  <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#A8B2C1" }}>
                    {V.sel.email} · joined {V.sel.joined}
                  </p>
                </div>{" "}
              </div>{" "}
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <span className="badge" style={{ ...cssStr(V.sel.ss) }}>
                  {V.sel.status}
                </span>
                <span
                  className="badge"
                  style={{ background: "rgba(248,249,250,.06)", color: "#C9D1DC" }}
                >
                  {V.sel.priv}
                </span>
                <span
                  className="badge"
                  style={{ background: "rgba(248,249,250,.06)", color: "#C9D1DC" }}
                >
                  Invite {V.sel.inv}
                </span>
              </div>{" "}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "10px",
                }}
              >
                {" "}
                <div style={{ borderRadius: "12px", background: "#12131A", padding: "12px" }}>
                  <span className="lbl" style={{ fontSize: "9px" }}>
                    Entries
                  </span>
                  <p className="bo" style={{ margin: "4px 0 0", fontSize: "22px" }}>
                    {V.sel.n}
                  </p>
                </div>{" "}
                <div style={{ borderRadius: "12px", background: "#12131A", padding: "12px" }}>
                  <span className="lbl" style={{ fontSize: "9px" }}>
                    Hidden
                  </span>
                  <p className="bo" style={{ margin: "4px 0 0", fontSize: "22px" }}>
                    {V.sel.hidden}
                  </p>
                </div>{" "}
                <div style={{ borderRadius: "12px", background: "#12131A", padding: "12px" }}>
                  <span className="lbl" style={{ fontSize: "9px" }}>
                    Friends
                  </span>
                  <p className="bo" style={{ margin: "4px 0 0", fontSize: "22px" }}>
                    {V.sel.fr}
                  </p>
                </div>{" "}
              </div>{" "}
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {" "}
                <span className="lbl" style={{ fontSize: "10px" }}>
                  Latest entries · owner view incl. hidden
                </span>{" "}
                <div style={{ borderRadius: "12px", background: "#12131A", padding: "4px 12px" }}>
                  {" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      minHeight: "40px",
                      alignItems: "center",
                      fontSize: "13px",
                      borderBottom: "1px solid rgba(248,249,250,.05)",
                    }}
                  >
                    <span>Death Note</span>
                    <span className="bo" style={{ color: "#D4AF37" }}>
                      ★ 9
                    </span>
                  </div>{" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      minHeight: "40px",
                      alignItems: "center",
                      fontSize: "13px",
                      borderBottom: "1px solid rgba(248,249,250,.05)",
                    }}
                  >
                    <span>Inception</span>
                    <span className="bo" style={{ color: "#D4AF37" }}>
                      ★ 9
                    </span>
                  </div>{" "}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      minHeight: "40px",
                      alignItems: "center",
                      fontSize: "13px",
                    }}
                  >
                    <span>Sample hidden entry</span>
                    <span
                      className="badge"
                      style={{ background: "rgba(168,178,193,.12)", color: "#C9D1DC" }}
                    >
                      Hidden
                    </span>
                  </div>{" "}
                </div>{" "}
              </div>{" "}
              {V.sel.isOwner ? (
                <>
                  {" "}
                  <p style={{ margin: "0", fontSize: "13px", color: "#A8B2C1" }}>
                    This is your owner account. It can't be suspended or removed.
                  </p>{" "}
                </>
              ) : null}{" "}
              {V.sel.canAct ? (
                <>
                  {" "}
                  {V.noConfirm ? (
                    <>
                      {" "}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                          gap: "10px",
                        }}
                      >
                        {" "}
                        <button className="btn btn-g" onClick={V.suspend}>
                          {V.suspendLabel}
                        </button>{" "}
                        <button className="btn btn-d" onClick={V.askRemove}>
                          Remove user
                        </button>{" "}
                      </div>{" "}
                    </>
                  ) : null}{" "}
                  {V.confirm ? (
                    <>
                      {" "}
                      <div
                        role="alertdialog"
                        aria-label="Confirm removal"
                        style={{
                          borderRadius: "12px",
                          border: "1px solid #E63946",
                          background: "rgba(193,18,31,.12)",
                          padding: "14px",
                          display: "flex",
                          flexDirection: "column",
                          gap: "10px",
                        }}
                      >
                        {" "}
                        <b style={{ fontSize: "14px" }}>
                          Remove {V.sel.name} and all {V.sel.n} entries?
                        </b>{" "}
                        <span style={{ fontSize: "13px", color: "#FFB3B8" }}>
                          This can't be undone. Export their data first if needed.
                        </span>{" "}
                        <div style={{ display: "flex", gap: "10px" }}>
                          <button className="btn btn-g" style={{ flex: "1" }} onClick={V.cancel}>
                            Cancel
                          </button>
                          <button className="btn btn-d" style={{ flex: "1" }} onClick={V.doRemove}>
                            Yes, remove
                          </button>
                        </div>{" "}
                      </div>{" "}
                    </>
                  ) : null}{" "}
                </>
              ) : null}{" "}
              <button className="btn btn-g">Export this user's data</button>{" "}
            </aside>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    </>
  );
}
