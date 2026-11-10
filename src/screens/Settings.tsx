// @ts-nocheck
/* Generated from the WATCHVERSE design file. */
import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/session";
import { useEntries, downloadJson, getSubs, getChars } from "@/lib/entries";
import { deleteMyAccount } from "@/lib/admin.functions";
import { FriendRequestBadge } from "@/lib/social";
import { uploadAvatar, removeAvatar } from "@/lib/avatar";
import { planImport, runImport } from "@/lib/importer";
import { fillMissingDetails } from "@/lib/media.functions";
import { usePrefs } from "@/lib/prefs";
import { DCLogic, useDC, cssStr } from "./dc";
import "./settings.css";

class Logic extends DCLogic {
  constructor(p) {
    super(p);
    this.state = {
      vis: "friends",
      t: { hideNew: false, spoilers: true, motion: true, particles: true, grain: true },
    };
  }
  renderVals() {
    const m = this.props.motion ?? true;
    const s = this.state;
    const mk = (key, l, sub) => {
      const on = !!s.t[key];
      return {
        l,
        s: sub,
        p: String(on),
        bg: on ? "linear-gradient(90deg,#C1121F,#1D4ED8)" : "#2A2D3A",
        x: on ? 25 : 3,
        flip: () => this.setState({ t: Object.assign({}, s.t, { [key]: !on }) }),
      };
    };
    return {
      root: m && s.t.motion ? "wv" : "wv rm",
      isPriv: this.props.vis === "private",
      isFri: this.props.vis === "friends",
      privCls: this.props.vis === "private" ? "opt on" : "opt",
      friCls: this.props.vis === "friends" ? "opt on" : "opt",
      toPriv: () => (this.props.setVis as any)?.("private"),
      toFri: () => (this.props.setVis as any)?.("friends"),
      privT: [
        mk(
          "hideNew",
          "Hide new entries by default",
          "New entries stay private until you show them.",
        ),
        mk("spoilers", "Blur spoiler notes", "Always blur spoiler notes until clicked."),
      ],
      appT: [
        mk(
          "motion",
          "Animations",
          "Page sweeps, card entrances and figure tilt. Off = reduced motion.",
        ),
        mk(
          "particles",
          "Light particles & embers",
          "Drifting particles on the dashboard and Hall.",
        ),
        mk("grain", "Film grain", "Subtle cinematic texture over every screen."),
      ],
    };
  }
}

function csvCell(v: unknown) {
  const s = v == null ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function SettingsScreen() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { me } = useMe();
  const { data: entries = [] } = useEntries();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const photoInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [plan, setPlan] = useState<ReturnType<typeof planImport> | null>(null);
  const [importing, setImporting] = useState<number | null>(null);
  const { prefs, save: savePrefs } = usePrefs();
  const checkinsPaused = (prefs.checkinPausedUntil ?? 0) > Date.now();

  async function onPhoto(file?: File) {
    if (!file || !me) return;
    setPhotoBusy(true);
    try {
      await uploadAvatar(me.id, file);
      qc.invalidateQueries({ queryKey: ["me"] });
      toast.success("Profile photo updated");
    } catch (e: any) {
      toast.error("Couldn't upload: " + (e?.message ?? "try another image"));
    } finally {
      setPhotoBusy(false);
      if (photoInput.current) photoInput.current.value = "";
    }
  }
  async function onRemovePhoto() {
    if (!me) return;
    setPhotoBusy(true);
    try {
      await removeAvatar(me.id, me.avatarUrl);
      qc.invalidateQueries({ queryKey: ["me"] });
      toast("Photo removed");
    } catch (e: any) {
      toast.error("Couldn't remove: " + e?.message);
    } finally {
      setPhotoBusy(false);
    }
  }
  async function onImportFile(file?: File) {
    if (!file || !me) return;
    try {
      const text = await file.text();
      const p = planImport(text, file.name, me.id, entries);
      if (!p.rows.length) {
        toast.info(
          p.skippedDup.length
            ? `All ${p.skippedDup.length} titles in that file are already in your library.`
            : "Couldn't find any titles in that file. It needs a “title” column (CSV) or a list of entries (JSON).",
        );
      } else setPlan(p);
    } catch {
      toast.error("That file couldn't be read. Use a WATCHVERSE JSON/CSV export or a CSV with a “title” column.");
    } finally {
      if (importInput.current) importInput.current.value = "";
    }
  }
  const [filling, setFilling] = useState(false);
  const missingPosters = entries.filter((e) => !e.poster_url && e.source !== "anilist").length;
  async function onFill() {
    setFilling(true);
    try {
      const r = await fillMissingDetails();
      qc.invalidateQueries({ queryKey: ["entries"] });
      if (!r.ok) toast.error(r.reason === "TMDB_KEY_MISSING" ? "TMDB isn't connected, so details can't be looked up." : "Couldn't fill details: " + r.reason);
      else
        toast.success(
          `Filled ${r.filled.length} title${r.filled.length === 1 ? "" : "s"}` +
            (r.notFound.length ? ` · couldn't match ${r.notFound.length}: ${r.notFound.slice(0, 4).join(", ")}${r.notFound.length > 4 ? "…" : ""}` : ""),
          { duration: 9000 },
        );
    } catch (e: any) {
      toast.error("Couldn't fill details: " + (e?.message ?? "try again"));
    } finally {
      setFilling(false);
    }
  }
  async function doImport() {
    if (!plan) return;
    setImporting(0);
    const r = await runImport(plan.rows, (n) => setImporting(n));
    setImporting(null);
    setPlan(null);
    qc.invalidateQueries({ queryKey: ["entries"] });
    toast.success(
      `Imported ${r.added} title${r.added === 1 ? "" : "s"}` +
        (r.dup ? ` · ${r.dup} duplicate${r.dup === 1 ? "" : "s"} skipped` : "") +
        (r.failed.length ? ` · ${r.failed.length} failed (${r.failed.slice(0, 2).join(", ")}…)` : ""),
    );
  }
  useEffect(() => {
    if (me) {
      setName(me.displayName === "there" ? "" : me.displayName);
      setUsername(me.username ?? "");
    }
  }, [me?.id]);

  async function setVis(vis: "private" | "friends") {
    if (!me || me.visibility === vis) return;
    const { error } = await supabase.from("profiles").update({ visibility: vis }).eq("id", me.id);
    if (error) return toast.error("Couldn't change visibility: " + error.message);
    qc.invalidateQueries({ queryKey: ["me"] });
    toast.success(vis === "private" ? "Your library is now private" : "Accepted friends can now see your library");
  }

  async function saveProfile() {
    if (!me) return;
    const u = username.trim().replace(/^@/, "").toLowerCase();
    if (u && !/^[a-z0-9_.]{3,20}$/.test(u))
      return toast.error("Username: 3–20 letters, numbers, dots or underscores.");
    setSavingProfile(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name.trim() || null, username: u || null })
      .eq("id", me.id);
    setSavingProfile(false);
    if (error)
      return toast.error(
        error.code === "23505" ? "That username is taken — try another." : "Couldn't save: " + error.message,
      );
    qc.invalidateQueries({ queryKey: ["me"] });
    toast.success("Profile saved");
  }

  function exportJson() {
    if (!entries.length) return toast.info("Nothing to export yet — log a title first.");
    downloadJson(`watchverse-entries-${new Date().toISOString().slice(0, 10)}.json`, entries);
  }
  function exportCsv() {
    if (!entries.length) return toast.info("Nothing to export yet — log a title first.");
    const cols = ["title", "category", "format", "year", "original_language", "status", "rating", "genres", "tags", "platform", "season", "episode", "started_at", "finished_at", "liked_text", "disliked_text"];
    const csv = [cols.join(","), ...entries.map((e: any) => cols.map((c) => csvCell(e[c])).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `watchverse-entries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }
  function exportTaste() {
    if (!entries.length) return toast.info("Nothing to export yet — log a title first.");
    downloadJson(`watchverse-taste-profile.json`, {
      about: "My WATCHVERSE taste profile — suggest what I should watch next, spoiler-free.",
      titles: entries.map((e) => ({
        title: e.title,
        type: [e.category, e.format].filter(Boolean).join(" / "),
        year: e.year,
        language: e.original_language,
        status: e.status,
        rating: e.rating,
        sub_ratings: getSubs(e),
        genres: [...(e.genres ?? []), ...(e.tags ?? [])],
        liked: e.liked_text,
        disliked: e.disliked_text,
        favourite_characters: getChars(e).map((c) => c.name),
      })),
    });
  }
  async function signOut() {
    await supabase.auth.signOut();
    qc.clear();
    navigate({ to: "/" });
  }
  async function deleteAccount() {
    try {
      await deleteMyAccount();
      await supabase.auth.signOut();
      qc.clear();
      toast.success("Your account was deleted.");
      navigate({ to: "/" });
    } catch (err: any) {
      toast.error(err?.message ?? "Couldn't delete the account.");
    }
  }

  const V = useDC(Logic, { vis: me?.visibility ?? "private", setVis });
  return (
    <>
      <div
        className={"s-settings " + V.root}
        style={{
          minHeight: "max(100vh, 1300px)",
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
          <Link className="on" to="/settings" aria-current="page">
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
          <header>
            <span className="lbl" style={{ color: "#E63946" }}>
              Account
            </span>
            <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "36px", fontWeight: "700" }}>
              Settings
            </h1>
          </header>{" "}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "28px", alignItems: "flex-start" }}>
            {" "}
            <nav
              className="snav glass"
              aria-label="Settings sections"
              style={{
                flex: "1 1 180px",
                maxWidth: "220px",
                padding: "10px",
                display: "flex",
                flexDirection: "column",
              }}
            >
              {" "}
              <a href="#profile">Profile</a>
              <a href="#privacy">Privacy</a>
              <a href="#appearance">Appearance & motion</a>
              <a href="#data">Your data</a>
              <a href="#danger" style={{ color: "#FF9AA2" }}>
                Danger zone
              </a>{" "}
            </nav>{" "}
            <div
              style={{
                flex: "999 1 520px",
                minWidth: "0",
                display: "flex",
                flexDirection: "column",
                gap: "22px",
              }}
            >
              {" "}
              <section
                id="profile"
                className="glass"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "18px" }}
              >
                {" "}
                <h2 className="lbl" style={{ margin: "0" }}>
                  Profile
                </h2>{" "}
                <div
                  style={{ display: "flex", gap: "22px", alignItems: "center", flexWrap: "wrap" }}
                >
                  {" "}
                  <span
                    style={{
                      width: "84px",
                      height: "84px",
                      borderRadius: "50%",
                      background: "linear-gradient(135deg, #C1121F, #1D4ED8)",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: "'Black Ops One', Impact, sans-serif",
                      fontSize: "30px",
                    }}
                  >
                    {me?.avatarUrl ? (
                      <img src={me.avatarUrl} alt="" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                    ) : (
                      (me?.displayName?.[0] ?? "?").toUpperCase()
                    )}
                  </span>{" "}
                  <input
                    ref={photoInput}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => onPhoto(e.target.files?.[0])}
                  />
                  <button
                    className={"btn btn-g" + (photoBusy ? " wv-busy" : "")}
                    disabled={photoBusy}
                    onClick={() => photoInput.current?.click()}
                  >
                    {photoBusy ? "Uploading…" : me?.avatarUrl ? "Change photo" : "Upload photo"}
                  </button>{" "}
                  {me?.avatarUrl ? (
                    <button className="btn btn-g" disabled={photoBusy} onClick={onRemovePhoto}>
                      Remove
                    </button>
                  ) : null}{" "}
                  <span
                    className="badge"
                    style={{
                      background: "rgba(212,175,55,.15)",
                      color: "#D4AF37",
                      border: "1px solid rgba(212,175,55,.5)",
                    }}
                  >
                    {me?.role === "owner" ? "Owner" : "Member"}
                  </span>{" "}
                  <span style={{ fontSize: "13px", color: "#A8B2C1" }}>{me?.email}</span>
                  <button className="btn btn-g" style={{ marginLeft: "auto" }} onClick={signOut}>
                    Sign out
                  </button>{" "}
                </div>{" "}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gap: "16px",
                  }}
                >
                  {" "}
                  <label className="fl">
                    Display name
                    <input className="inp" value={name} onChange={(e) => setName(e.target.value)} placeholder="What friends call you" />
                  </label>{" "}
                  <label className="fl">
                    Username
                    <input className="inp" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. phani" />
                  </label>{" "}
                  <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-end" }}>
                    <button className={"btn btn-p" + (savingProfile ? " wv-busy" : "")} onClick={saveProfile}>
                      {savingProfile ? "Saving…" : "Save profile"}
                    </button>
                  </div>{" "}
                </div>{" "}
              </section>{" "}
              <section
                id="privacy"
                className="glass"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "16px" }}
              >
                {" "}
                <h2 className="lbl" style={{ margin: "0" }}>
                  Privacy
                </h2>{" "}
                <span style={{ fontSize: "14px", color: "#C9D1DC" }}>
                  Who can see your profile?
                </span>{" "}
                <div
                  style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}
                  role="radiogroup"
                  aria-label="Profile visibility"
                >
                  {" "}
                  <label className={V.privCls}>
                    <input type="radio" name="vis" checked={V.isPriv} onChange={V.toPriv} />
                    <span>
                      <b style={{ display: "block", fontSize: "15px" }}>Private</b>
                      <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                        Only you can see your library.
                      </span>
                    </span>
                  </label>{" "}
                  <label className={V.friCls}>
                    <input type="radio" name="vis" checked={V.isFri} onChange={V.toFri} />
                    <span>
                      <b style={{ display: "block", fontSize: "15px" }}>Friends only</b>
                      <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
                        Accepted friends see entries you haven't hidden.
                      </span>
                    </span>
                  </label>{" "}
                </div>{" "}
                {(V.privT || []).map((t, __i5) => (
                  <Fragment key={__i5}>
                    {" "}
                    <div className="srow">
                      <span>
                        <b style={{ display: "block", fontSize: "15px" }}>{t.l}</b>
                        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>{t.s}</span>
                      </span>
                      <button
                        className="tg"
                        role="switch"
                        aria-checked={t.p}
                        aria-label={t.l}
                        onClick={t.flip}
                        style={{ background: t.bg }}
                      >
                        <span style={{ left: `${t.x}px` }}></span>
                      </button>
                    </div>{" "}
                  </Fragment>
                ))}{" "}
                <p
                  style={{
                    margin: "0",
                    fontSize: "13px",
                    color: "#E9E2C6",
                    padding: "12px 14px",
                    borderRadius: "10px",
                    background: "rgba(212,175,55,.08)",
                    border: "1px solid rgba(212,175,55,.3)",
                  }}
                >
                  Reminder for members: the site owner can view and manage all accounts and entries.
                </p>{" "}
              </section>{" "}
              <section
                id="appearance"
                className="glass"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "6px" }}
              >
                {" "}
                <h2 className="lbl" style={{ margin: "0 0 8px" }}>
                  Appearance & motion
                </h2>{" "}
                {(V.appT || []).map((t, __i5) => (
                  <Fragment key={__i5}>
                    {" "}
                    <div className="srow">
                      <span>
                        <b style={{ display: "block", fontSize: "15px" }}>{t.l}</b>
                        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>{t.s}</span>
                      </span>
                      <button
                        className="tg"
                        role="switch"
                        aria-checked={t.p}
                        aria-label={t.l}
                        onClick={t.flip}
                        style={{ background: t.bg }}
                      >
                        <span style={{ left: `${t.x}px` }}></span>
                      </button>
                    </div>{" "}
                  </Fragment>
                ))}{" "}
              </section>{" "}
              <section
                id="data"
                className="glass"
                style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "14px" }}
              >
                {" "}
                <h2 className="lbl" style={{ margin: "0" }}>
                  Your data
                </h2>{" "}
                <p style={{ margin: "0", fontSize: "14px", color: "#A8B2C1", lineHeight: "1.5" }}>
                  Download every entry, rating and note. The taste profile export is ready to paste
                  into an AI chat for deeper suggestions.
                </p>{" "}
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
                  <button className="btn btn-g" onClick={exportJson}>Export JSON</button>
                  <button className="btn btn-g" onClick={exportCsv}>Export CSV</button>
                  <button className="btn btn-p" onClick={exportTaste}>Export taste profile</button>
                  <input
                    ref={importInput}
                    type="file"
                    accept=".json,.csv,application/json,text/csv"
                    hidden
                    onChange={(e) => onImportFile(e.target.files?.[0])}
                  />
                  <button className="btn btn-g" onClick={() => importInput.current?.click()} disabled={importing != null}>
                    Import entries
                  </button>
                </div>{" "}
                {plan ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                      padding: "16px",
                      borderRadius: "12px",
                      border: "1px solid rgba(212,175,55,.4)",
                      background: "rgba(212,175,55,.06)",
                    }}
                  >
                    <b>
                      Ready to import {plan.rows.length} title{plan.rows.length === 1 ? "" : "s"} from {plan.format}
                    </b>
                    <span style={{ fontSize: "13px", color: "#A8B2C1", lineHeight: "1.5" }}>
                      {plan.rows.slice(0, 6).map((r) => r.title).join(", ")}
                      {plan.rows.length > 6 ? ` and ${plan.rows.length - 6} more` : ""}.
                      {plan.skippedDup.length ? ` ${plan.skippedDup.length} already in your library will be skipped.` : ""}
                      {plan.skippedBad ? ` ${plan.skippedBad} row${plan.skippedBad === 1 ? "" : "s"} had no title.` : ""}
                    </span>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button className={"btn btn-p" + (importing != null ? " wv-busy" : "")} disabled={importing != null} onClick={doImport}>
                        {importing != null ? `Importing… ${importing}/${plan.rows.length}` : `Import ${plan.rows.length}`}
                      </button>
                      <button className="btn btn-g" disabled={importing != null} onClick={() => setPlan(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : null}
                <p style={{ margin: "0", fontSize: "12px", color: "#7D8696", lineHeight: "1.5" }}>
                  Import takes a WATCHVERSE export or any CSV with a <b>title</b> column (optional: category, status,
                  rating, year, language, genres, finished). Titles already in your library are skipped.
                </p>
                {missingPosters ? (
                  <button
                    className={"btn btn-g" + (filling ? " wv-busy" : "")}
                    style={{ alignSelf: "flex-start" }}
                    disabled={filling}
                    onClick={onFill}
                  >
                    {filling ? "Looking up posters…" : `Fill in missing posters & details (${missingPosters})`}
                  </button>
                ) : null}
                {checkinsPaused ? (
                  <button
                    className="btn btn-g"
                    style={{ alignSelf: "flex-start" }}
                    onClick={() => {
                      savePrefs.mutate({ checkinPausedUntil: 0 });
                      toast.success("Character check-ins are back on");
                    }}
                  >
                    Resume character check-ins
                  </button>
                ) : null}
              </section>{" "}
              <section
                id="danger"
                className="glass"
                style={{
                  padding: "26px",
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "16px",
                  justifyContent: "space-between",
                  alignItems: "center",
                  borderColor: "rgba(230,57,70,.45)",
                }}
              >
                {" "}
                <div>
                  <h2 className="lbl" style={{ margin: "0", color: "#FF9AA2" }}>
                    Danger zone
                  </h2>
                  <p style={{ margin: "6px 0 0", fontSize: "14px", color: "#A8B2C1" }}>
                    Deleting your account removes your library permanently.
                  </p>
                </div>{" "}
                {me?.role === "owner" ? (
                  <span style={{ fontSize: "13px", color: "#A8B2C1", maxWidth: "260px" }}>
                    The owner account can't be deleted from here.
                  </span>
                ) : confirmDelete ? (
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button className="btn btn-d" onClick={deleteAccount}>Yes, delete forever</button>
                    <button className="btn btn-g" onClick={() => setConfirmDelete(false)}>Cancel</button>
                  </div>
                ) : (
                  <button className="btn btn-d" onClick={() => setConfirmDelete(true)}>Delete account</button>
                )}{" "}
              </section>{" "}
            </div>{" "}
          </div>{" "}
        </main>{" "}
      </div>
    </>
  );
}
