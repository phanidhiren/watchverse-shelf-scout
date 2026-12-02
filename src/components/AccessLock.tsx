import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

/** Where buyers pay and get codes. */
export const SHOP_HANDLE = "pocketforge.in";
const SHOP_URL = `https://www.instagram.com/${SHOP_HANDLE}/`;

/** Whole days until a paid plan ends; null for free accounts that never expire. */
export function daysLeft(until: string | null | undefined): number | null {
  if (!until) return null;
  return Math.ceil((new Date(until).getTime() - Date.now()) / 864e5);
}

function fmt(until: string) {
  return new Date(until).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function redeemError(m: string) {
  if (m.includes("invalid_invite")) return "That code isn't valid or was already used.";
  if (m.includes("no_expiry")) return "Your account has free access, so it doesn't need a code.";
  return "Couldn't apply the code. Please try again.";
}

function RenewForm({ compact = false }: { compact?: boolean }) {
  const qc = useQueryClient();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  async function redeem() {
    const c = code.trim().toUpperCase();
    if (!c) {
      toast.error("Enter the code you received.");
      return;
    }
    setBusy(true);
    const { data, error } = await (supabase as any).rpc("redeem_code", { _code: c });
    setBusy(false);
    if (error) {
      toast.error(redeemError(error.message ?? ""));
      return;
    }
    setCode("");
    toast.success(`Renewed! Your access now runs until ${fmt(String(data))}.`);
    qc.invalidateQueries({ queryKey: ["me"] });
  }
  return (
    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
      <input
        aria-label="Renewal code"
        placeholder="WV-XXXX-XXXX"
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        onKeyDown={(e) => e.key === "Enter" && redeem()}
        style={{
          flex: "1 1 180px",
          minHeight: compact ? "40px" : "52px",
          borderRadius: "12px",
          border: "1px solid rgba(248,249,250,.14)",
          background: "#12131A",
          color: "#F8F9FA",
          padding: "0 14px",
          font: "600 15px Inter, sans-serif",
          letterSpacing: ".12em",
        }}
      />
      <button
        onClick={redeem}
        disabled={busy}
        style={{
          minHeight: compact ? "40px" : "52px",
          padding: "0 20px",
          borderRadius: "12px",
          border: 0,
          color: "#F8F9FA",
          font: "600 15px Inter, sans-serif",
          cursor: "pointer",
          background: "linear-gradient(90deg,#C1121F,#1D4ED8)",
        }}
      >
        {busy ? "Applying…" : "Apply code"}
      </button>
    </div>
  );
}

/** Full-screen lock once a paid plan has ended. Entries are kept, nothing is deleted. */
export function AccessLock({ until }: { until: string }) {
  async function signOut() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }
  return (
    <div
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(60% 50% at 30% 20%, rgba(193,18,31,.35), transparent 70%), radial-gradient(60% 50% at 80% 90%, rgba(29,78,216,.4), transparent 70%), #0A0A0F",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        color: "#F8F9FA",
        fontFamily: "Inter, system-ui, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "480px",
          width: "100%",
          padding: "32px",
          borderRadius: "16px",
          background: "rgba(27,29,39,.75)",
          border: "1px solid rgba(248,249,250,.08)",
          display: "flex",
          flexDirection: "column",
          gap: "18px",
        }}
      >
        <span style={{ fontFamily: "'Cinzel Decorative', Georgia, serif", fontSize: "24px", fontWeight: 700 }}>
          Your access has ended
        </span>
        <p style={{ margin: 0, color: "#C9D1DC", lineHeight: 1.6 }}>
          Your WATCHVERSE plan ended on <b>{fmt(until)}</b>. Your library is safe — nothing has been deleted.
          Renew to pick up right where you left off.
        </p>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <span style={{ padding: "8px 12px", borderRadius: "10px", background: "#12131A", fontWeight: 600 }}>₹59 · 1 month</span>
          <span style={{ padding: "8px 12px", borderRadius: "10px", background: "#12131A", fontWeight: 600 }}>₹119 · 1 year</span>
        </div>
        <p style={{ margin: 0, color: "#C9D1DC", lineHeight: 1.6 }}>
          DM{" "}
          <a href={SHOP_URL} target="_blank" rel="noreferrer" style={{ color: "#8FB6FF" }}>
            @{SHOP_HANDLE}
          </a>{" "}
          on Instagram to get a renewal code, then enter it here.
        </p>
        <RenewForm />
        <button
          onClick={signOut}
          style={{ alignSelf: "flex-start", background: "none", border: 0, color: "#A8B2C1", cursor: "pointer", font: "500 14px Inter, sans-serif" }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

/** Slim reminder shown during the last 3 days of a paid plan. */
export function AccessBanner({ until, daysLeft: left }: { until: string; daysLeft: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      role="status"
      style={{
        position: "relative",
        zIndex: 40,
        background: "linear-gradient(90deg, rgba(193,18,31,.92), rgba(29,78,216,.92))",
        color: "#F8F9FA",
        padding: "10px 16px",
        font: "500 14px Inter, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
        alignItems: "center",
      }}
    >
      <span>
        Your access ends on <b>{fmt(until)}</b> ({left} day{left === 1 ? "" : "s"} left).{" "}
        <button
          onClick={() => setOpen((o) => !o)}
          style={{ background: "none", border: 0, color: "#fff", textDecoration: "underline", cursor: "pointer", font: "600 14px Inter, sans-serif" }}
        >
          {open ? "Close" : "Renew"}
        </button>
      </span>
      {open ? (
        <div style={{ width: "100%", maxWidth: "460px" }}>
          <p style={{ margin: "0 0 8px", textAlign: "center" }}>
            ₹59/month or ₹119/year · DM{" "}
            <a href={SHOP_URL} target="_blank" rel="noreferrer" style={{ color: "#fff" }}>
              @{SHOP_HANDLE}
            </a>{" "}
            for a code
          </p>
          <RenewForm compact />
        </div>
      ) : null}
    </div>
  );
}
