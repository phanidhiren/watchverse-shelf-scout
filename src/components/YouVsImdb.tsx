/* Stats: your ratings next to IMDb's — a scatter plot plus the titles where you disagree most. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { refreshImdbRatings } from "@/lib/media.functions";
import { fmtRating, type Entry } from "@/lib/entries";

const CAT_COLOUR: Record<string, string> = { Movie: "#E63946", Series: "#3A86FF", Anime: "#D4AF37" };

export function YouVsImdb({ entries }: { entries: Entry[] }) {
  const qc = useQueryClient();
  const rated = entries.filter((e) => e.rating != null);
  const pending = rated.filter((e) => !e.imdb_checked_at).length;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const started = useRef(false);

  // Fetch missing IMDb ratings in the background, 12 at a time.
  useEffect(() => {
    if (!pending || started.current) return;
    started.current = true;
    setBusy(true);
    (async () => {
      for (let round = 0; round < 25; round++) {
        const r = await refreshImdbRatings().catch(() => null);
        if (!r?.ok) {
          setErr(r?.reason === "OMDB_KEY_MISSING" ? "IMDb lookups aren't set up (OMDb key missing)." : "Couldn't reach IMDb right now.");
          break;
        }
        qc.invalidateQueries({ queryKey: ["entries"] });
        if (!r.remaining || !r.done) break;
      }
      setBusy(false);
    })();
  }, [pending, qc]);

  const pts = useMemo(
    () =>
      rated
        .filter((e) => e.imdb_rating != null)
        .map((e) => ({ e, you: Number(e.rating), imdb: Number(e.imdb_rating), gap: Number(e.rating) - Number(e.imdb_rating) })),
    [rated],
  );
  if (!rated.length) return null;

  const avgGap = pts.length ? pts.reduce((a, p) => a + p.gap, 0) / pts.length : 0;
  const higher = [...pts].sort((a, b) => b.gap - a.gap).filter((p) => p.gap >= 0.8).slice(0, 5);
  const lower = [...pts].sort((a, b) => a.gap - b.gap).filter((p) => p.gap <= -0.8).slice(0, 5);
  const agree = pts.filter((p) => Math.abs(p.gap) <= 0.5).length;

  // Scatter: x = IMDb (3–10), y = you (0–10)
  const W = 520, H = 320, P = 36;
  const x = (v: number) => P + ((Math.max(3, v) - 3) / 7) * (W - P * 2);
  const y = (v: number) => H - P - (v / 10) * (H - P * 2);

  return (
    <section className="glass" style={{ padding: "26px", display: "flex", flexDirection: "column", gap: "18px", flexBasis: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", alignItems: "baseline" }}>
        <h2 className="lbl" style={{ margin: 0 }}>You vs IMDb</h2>
        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
          {busy ? `Fetching IMDb ratings… ${rated.length - pending} of ${rated.length}` : `${pts.length} of ${rated.length} rated titles matched on IMDb`}
        </span>
      </div>
      {err ? <span style={{ fontSize: "13px", color: "#FFB3B8" }}>{err}</span> : null}
      {pts.length ? (
        <>
          <div style={{ display: "flex", gap: "28px", flexWrap: "wrap" }}>
            <Stat big={`${avgGap >= 0 ? "+" : ""}${avgGap.toFixed(1)}`} label={avgGap >= 0 ? "you rate higher than IMDb on average" : "you rate lower than IMDb on average"} />
            <Stat big={`${Math.round((100 * agree) / pts.length)}%`} label="within ±0.5 of IMDb" />
            <Stat big={String(higher.length + lower.length)} label="big disagreements (±0.8+)" />
          </div>
          <div style={{ display: "flex", gap: "26px", flexWrap: "wrap", alignItems: "flex-start" }}>
            <svg viewBox={`0 0 ${W} ${H}`} style={{ flex: "1 1 420px", maxWidth: "560px", width: "100%" }} role="img" aria-label="Your rating versus IMDb rating">
              {[0, 2, 4, 6, 8, 10].map((v) => (
                <g key={"y" + v}>
                  <line x1={P} x2={W - P} y1={y(v)} y2={y(v)} stroke="rgba(248,249,250,.06)" />
                  <text x={P - 8} y={y(v) + 4} fill="#7D8696" fontSize="11" textAnchor="end">{v}</text>
                </g>
              ))}
              {[3, 4, 5, 6, 7, 8, 9, 10].map((v) => (
                <text key={"x" + v} x={x(v)} y={H - P + 18} fill="#7D8696" fontSize="11" textAnchor="middle">{v}</text>
              ))}
              <line x1={x(3)} y1={y(3)} x2={x(10)} y2={y(10)} stroke="rgba(212,175,55,.45)" strokeDasharray="5 5" />
              <text x={x(9.9)} y={y(10) - 6} fill="#D4AF37" fontSize="10" textAnchor="end">same as IMDb</text>
              <text x={W / 2} y={H - 4} fill="#A8B2C1" fontSize="11" textAnchor="middle">IMDb rating</text>
              <text x={12} y={H / 2} fill="#A8B2C1" fontSize="11" textAnchor="middle" transform={`rotate(-90 12 ${H / 2})`}>Your rating</text>
              {pts.map((p) => (
                <circle key={p.e.id} cx={x(p.imdb)} cy={y(p.you)} r="5" fill={CAT_COLOUR[p.e.category] ?? "#A8B2C1"} fillOpacity=".8" stroke="#0A0A0F">
                  <title>{`${p.e.title}: you ${fmtRating(p.you)} · IMDb ${p.imdb.toFixed(1)}`}</title>
                </circle>
              ))}
            </svg>
            <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: "16px" }}>
              <Gap title="You loved it more than IMDb" list={higher} tone="#7CF0A8" />
              <Gap title="IMDb liked it more than you" list={lower} tone="#FF9AA2" />
              <div style={{ display: "flex", gap: "14px", fontSize: "12px", color: "#A8B2C1" }}>
                {Object.entries(CAT_COLOUR).map(([k, c]) => (
                  <span key={k} style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
                    <i style={{ width: "10px", height: "10px", borderRadius: "50%", background: c, display: "inline-block" }} />
                    {k}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : !busy && !err ? (
        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>No IMDb matches yet.</span>
      ) : null}
    </section>
  );
}

function Stat({ big, label }: { big: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
      <b className="bo" style={{ fontSize: "34px", background: "linear-gradient(90deg,#E63946,#3A86FF)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{big}</b>
      <span style={{ fontSize: "12px", color: "#A8B2C1", maxWidth: "170px" }}>{label}</span>
    </div>
  );
}

function Gap({ title, list, tone }: { title: string; list: { e: Entry; you: number; imdb: number; gap: number }[]; tone: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
      <span className="lbl" style={{ fontSize: "10px", color: tone }}>{title}</span>
      {list.length ? (
        list.map((p) => (
          <Link key={p.e.id} to="/title" search={{ id: p.e.id }} style={{ display: "flex", justifyContent: "space-between", gap: "10px", fontSize: "14px", color: "#E1E6EE", textDecoration: "none" }}>
            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.e.title}</span>
            <span style={{ whiteSpace: "nowrap", color: "#A8B2C1" }}>
              you {fmtRating(p.you)} · IMDb {p.imdb.toFixed(1)} <b style={{ color: tone }}>{p.gap > 0 ? "+" : ""}{p.gap.toFixed(1)}</b>
            </span>
          </Link>
        ))
      ) : (
        <span style={{ fontSize: "13px", color: "#7D8696" }}>None — you're in sync here.</span>
      )}
    </div>
  );
}
