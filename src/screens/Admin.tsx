// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { adminListUsers, adminSetSuspended, adminRemoveUser } from "@/lib/admin.functions";
import { DCLogic, useDC, cssStr } from "./dc";
import "./admin.css";
import { exportEveryone, exportMember } from "@/lib/exporter";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = { sel: 0, confirm: false };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const ss = {
      Active:
        "background: rgba(58,134,255,.15); color: #8FB6FF; border: 1px solid rgba(58,134,255,.5)",
      Suspended: "background: rgba(193,18,31,.18); color: #FF9AA2; border: 1px solid #C1121F",
    };
    const users = ((this.props.users as any[]) ?? []).map((u, k) =>
      Object.assign({}, u, {
        ss: ss[u.status],
        rc: k === s.sel ? "sel" : "",
        roleC: u.role === "Owner" ? "#D4AF37" : "#C9D1DC",
        pick: () => this.setState({ sel: k, confirm: false }),
      }),
    );
    const selIdx = Math.max(0, Math.min(s.sel, users.length - 1));
    const sel0 = users[selIdx] ?? {
      name: "Loading…", i: "·", c: "#12131A", role: "Member", status: "Active", n: 0, priv: "—", last: "—",
      email: "", joined: "—", inv: "—", access: "—", hidden: 0, fr: 0, id: null,
    };
    const sel = Object.assign({}, sel0, {
      isOwner: sel0.role === "Owner",
      canAct: sel0.role !== "Owner",
    });

    const ist = {
      Unused: "background: rgba(58,134,255,.15); color: #8FB6FF",
      Used: "background: rgba(248,249,250,.08); color: #C9D1DC",
      Expired: "background: rgba(168,178,193,.08); color: #7D8796",
      Revoked: "background: rgba(193,18,31,.15); color: #FF9AA2",
    };
    const rawInvites = (this.props.invites as any[]) ?? [];
    const invites = rawInvites.map((v, k) => ({
      code: v.code,
      state: v.state,
      ss: ist[v.state],
      note:
        (v.planLabel ? v.planLabel + " · " : "") +
        (v.state === "Used"
          ? "Used by " + v.by
          : v.state === "Unused"
            ? "Single use · not used yet"
            : v.state === "Revoked"
              ? "Revoked by you"
              : "Expired unused") +
        (v.memo ? " · " + v.memo : ""),
      bc: v.state === "Unused" ? "rgba(58,134,255,.4)" : "rgba(248,249,250,.08)",
      canRevoke: v.state === "Unused",
      locked: v.state !== "Unused",
      copy: () => (this.props.copy as any)?.(v.code),
      revoke: () => (this.props.revoke as any)?.(v.id),
    }));
    return {
      root: m ? "wv" : "wv rm",
      users,
      sel,
      invites,
      userCount: users.length,
      openInvites: rawInvites.filter((v) => v.state === "Unused").length,
      newInvite: () => (this.props.createInvite as any)?.(),
      suspendLabel: sel.status === "Suspended" ? "Reinstate" : "Suspend",
      suspend: () => (this.props.suspend as any)?.(sel.id, sel.status !== "Suspended"),
      confirm: s.confirm,
      noConfirm: !s.confirm,
      askRemove: () => this.setState({ confirm: true }),
      cancel: () => this.setState({ confirm: false }),
      doRemove: () => {
        (this.props.remove as any)?.(sel.id, sel.name);
        this.setState({ sel: 0, confirm: false });
      },
    };
  }
}

/** Plan status shown on a member: free, active until a date, or expired. */
function accessLabel(role, until) {
  if (role === "owner") return "Owner · no expiry";
  if (!until) return "Free · no expiry";
  const t = new Date(until).getTime();
  const date = new Date(until).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const days = Math.ceil((t - Date.now()) / 864e5);
  return days > 0 ? `Paid · until ${date} (${days} day${days === 1 ? "" : "s"} left)` : `Expired ${date}`;
}

const AV_COLOURS = ["#1D4ED8", "#C1121F", "#3a3e4d", "#6a3a8a", "#8a5a14", "#1f4a3a"];

function ago(iso) {
  if (!iso) return "Never";
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 5) return "Now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 14) return `${d} days ago`;
  return `${Math.round(d / 7)} weeks ago`;
}

export default function AdminScreen() {
  const qc = useQueryClient();
  const { me } = useMe();
  const usersQ = useQuery({ queryKey: ["admin-users"], queryFn: () => adminListUsers() });
  const invitesQ = useQuery({
    queryKey: ["admin-invites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("invite_codes")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-invites"] });
  };
  const nameById = new Map((usersQ.data ?? []).map((u) => [u.id, u.name]));
  const users = (usersQ.data ?? []).map((u, k) => ({
    id: u.id,
    name: u.id === me?.id ? `${u.name} (you)` : u.name,
    i: (u.name[0] ?? "?").toUpperCase(),
    c: u.role === "owner" ? "#12131A" : AV_COLOURS[k % AV_COLOURS.length],
    role: u.role === "owner" ? "Owner" : "Member",
    status: u.suspended ? "Suspended" : "Active",
    n: u.entryCount,
    priv: u.visibility,
    last: ago(u.lastSignInAt),
    email: u.email,
    joined: new Date(u.joinedAt).toLocaleDateString("en-GB", { month: "short", year: "numeric" }),
    inv: u.inviteCode ?? "—",
    access: accessLabel(u.role, u.accessUntil),
    hidden: u.hiddenCount,
    fr: "—",
  }));
  const invites = (invitesQ.data ?? []).map((v) => ({
    id: v.id,
    code: v.code,
    state: v.revoked ? "Revoked" : v.used_by ? "Used" : "Unused",
    by: nameById.get(v.used_by) ?? "a member",
    planLabel: v.plan === "yearly" ? "Yearly · 365 days" : v.plan === "monthly" ? "Monthly · 30 days" : "",
    memo: v.note ?? "",
  }));
  const [plan, setPlan] = useState<"monthly" | "yearly">("monthly");
  const [memo, setMemo] = useState("");
  const createInvite = useMutation({
    mutationFn: async () => {
      let { data, error } = await (supabase as any).rpc("owner_create_invite", {
        _plan: plan,
        _note: memo.trim() || null,
      });
      // Database not on paid plans yet: fall back to a plain one-use code.
      if (error && (error.code === "PGRST202" || /could not find the function/i.test(error.message ?? ""))) {
        ({ data, error } = await (supabase as any).rpc("owner_create_invite"));
        if (!error) toast.warning("Plans aren't switched on in the database yet — this code has no expiry.");
      }
      if (error) throw error;
      setMemo("");
      return data as string;
    },
    onSuccess: (code) => {
      refresh();
      navigator.clipboard?.writeText(code).catch(() => {});
      toast.success(
        `${plan === "yearly" ? "Yearly" : "Monthly"} code ${code} created and copied — works once.`,
      );
    },
    onError: (e) => toast.error("Couldn't create invite: " + e.message),
  });
  async function revoke(id) {
    const { error } = await supabase.from("invite_codes").update({ revoked: true }).eq("id", id);
    if (error) return toast.error("Couldn't revoke: " + error.message);
    refresh();
    toast.success("Invite revoked");
  }
  async function suspend(userId, on) {
    if (!userId) return;
    try {
      await adminSetSuspended({ data: { userId, suspend: on } });
      refresh();
      toast.success(on ? "Member suspended" : "Member reinstated");
    } catch (e) {
      toast.error(e?.message ?? "Couldn't update member");
    }
  }
  async function remove(userId, name) {
    if (!userId) return;
    try {
      await adminRemoveUser({ data: { userId } });
      refresh();
      toast.success(`${name} was removed`);
    } catch (e) {
      toast.error(e?.message ?? "Couldn't remove member");
    }
  }
  function copy(code) {
    navigator.clipboard?.writeText(code).then(
      () => toast.success(`Copied ${code}`),
      () => toast.info(code),
    );
  }
  const totalEntries = (usersQ.data ?? []).reduce((a, u) => a + u.entryCount, 0);
  const activeWeek = (usersQ.data ?? []).filter(
    (u) => u.lastSignInAt && Date.now() - new Date(u.lastSignInAt).getTime() < 7 * 864e5,
  ).length;
  const [exporting, setExporting] = useState<string | null>(null);
  const members = (usersQ.data ?? []).map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role, joinedAt: u.joinedAt }));
  async function runExport(key: string, job: () => Promise<number>) {
    setExporting(key);
    try {
      const n = await job();
      toast.success(`Exported ${n} entr${n === 1 ? "y" : "ies"}`);
    } catch (e: any) {
      toast.error("Export failed: " + (e?.message ?? "try again"));
    } finally {
      setExporting(null);
    }
  }
  const V = useDC(Logic, {
    users,
    invites,
    createInvite: () => createInvite.mutate(),
    revoke,
    suspend,
    remove,
    copy,
  });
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
              {usersQ.isLoading ? "Loading members…" : usersQ.isError ? "Couldn't load members" : "Live data"}
            </span>{" "}
            {members.length ? (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {(["json", "csv"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    className={"btn btn-g" + (exporting === `all-${fmt}` ? " wv-busy" : "")}
                    disabled={!!exporting}
                    onClick={() => runExport(`all-${fmt}`, () => exportEveryone(members, fmt))}
                    style={{ minHeight: "40px", fontSize: "14px" }}
                  >
                    {exporting === `all-${fmt}` ? "Exporting…" : `Export everyone · ${fmt.toUpperCase()}`}
                  </button>
                ))}
              </div>
            ) : null}{" "}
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
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>open sign-up</span>
            </div>{" "}
            <div className="glass st" style={{ padding: "20px", animationDelay: ".06s" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Active this week
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px", color: "#3A86FF" }}>
                {activeWeek}
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>of {V.userCount}</span>
            </div>{" "}
            <div className="glass st" style={{ padding: "20px", animationDelay: ".12s" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                Total entries
              </span>
              <p className="bo" style={{ margin: "6px 0 0", fontSize: "36px" }}>
                {totalEntries}
              </p>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>across all libraries</span>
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
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  <select
                    aria-label="Plan for the new code"
                    value={plan}
                    onChange={(e) => setPlan(e.target.value as "monthly" | "yearly")}
                    style={{ minHeight: "44px", borderRadius: "10px", background: "#12131A", color: "#F8F9FA", border: "1px solid rgba(248,249,250,.12)", padding: "0 10px", font: "500 14px Inter, sans-serif" }}
                  >
                    <option value="monthly">Monthly · ₹59 · 30 days</option>
                    <option value="yearly">Yearly · ₹119 · 365 days</option>
                  </select>
                  <input
                    aria-label="Note, e.g. buyer's Instagram handle"
                    placeholder="Note (e.g. @buyer)"
                    value={memo}
                    maxLength={80}
                    onChange={(e) => setMemo(e.target.value)}
                    style={{ minHeight: "44px", width: "170px", borderRadius: "10px", background: "#12131A", color: "#F8F9FA", border: "1px solid rgba(248,249,250,.12)", padding: "0 12px", font: "500 14px Inter, sans-serif" }}
                  />
                  <button className="btn btn-p" onClick={V.newInvite} disabled={createInvite.isPending}>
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
                    Generate code
                  </button>
                  </div>{" "}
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
                              onClick={v.copy}
                              style={{ minHeight: "36px", fontSize: "12px", padding: "0 10px" }}
                            >
                              Copy
                            </button>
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
                <span
                  className="badge"
                  style={{ background: "rgba(212,175,55,.12)", color: "#E9D48A" }}
                >
                  {V.sel.access}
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
              {V.sel.id ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <span className="lbl" style={{ fontSize: "10px" }}>Export {V.sel.name}'s data</span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
                    {(["json", "csv"] as const).map((fmt) => {
                      const key = `${V.sel.id}-${fmt}`;
                      const m = members.find((x) => x.id === V.sel.id);
                      return (
                        <button
                          key={fmt}
                          className={"btn btn-g" + (exporting === key ? " wv-busy" : "")}
                          disabled={!!exporting || !m}
                          onClick={() => m && runExport(key, () => exportMember(m, fmt))}
                        >
                          {exporting === key ? "Exporting…" : fmt.toUpperCase()}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}{" "}
            </aside>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    </>
  );
}
