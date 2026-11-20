/* Details view for a Suggest pick: synopsis, ratings, cast, trailer, where to watch, quick actions. */
import { useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { WhereToWatch } from "@/components/WhereToWatch";
import { tmdbOverview, tmdbDetails, externalRatings, type WatchInfo } from "@/lib/media.functions";
import { aniListDetail, langName } from "@/lib/anilist";

type Pick = {
  externalId: string;
  source: "tmdb" | "anilist";
  title: string;
  year: number | null;
  category?: string;
  posterUrl: string | null;
  backdropUrl?: string | null;
  genres?: string[];
  originalLanguage?: string | null;
  episodes?: number | null;
  runtime?: number | null;
  quality?: number | null;
  imdbRating?: string | null;
  rottenTomatoes?: string | null;
  match?: number;
  aiPick?: boolean;
};

export default function SuggestDetail({
  s,
  why,
  watchInfo,
  watchLoading,
  onClose,
  onPlan,
  onSeen,
  onSkip,
}: {
  s: Pick | null;
  why: string;
  watchInfo: WatchInfo | null | undefined;
  watchLoading: boolean;
  onClose: () => void;
  onPlan: () => void;
  onSeen: () => void;
  onSkip: () => void;
}) {
  const isAni = s?.source === "anilist";
  const id = s?.externalId ?? "";

  const tm = useQuery({
    queryKey: ["sd-tmdb", id],
    enabled: !!s && !isAni,
    staleTime: 30 * 60 * 1000,
    queryFn: async () => {
      const [ov, det] = await Promise.all([tmdbOverview({ data: { externalId: id } }), tmdbDetails({ data: { externalId: id } })]);
      const ratings = det?.imdbId ? await externalRatings({ data: { imdbId: det.imdbId } }) : null;
      return { ov, det, ratings };
    },
  });
  const ani = useQuery({
    queryKey: ["sd-ani", id],
    enabled: !!s && isAni,
    staleTime: 30 * 60 * 1000,
    queryFn: () => aniListDetail(Number(id.replace("anilist:", ""))),
  });

  if (!s) return null;
  const loading = isAni ? ani.isLoading : tm.isLoading;
  const overview = isAni ? ani.data?.overview : tm.data?.ov?.overview;
  const trailer = isAni ? ani.data?.trailerKey : tm.data?.ov?.trailerKey;
  const link = isAni ? ani.data?.url : tm.data?.ov?.tmdbUrl;
  const cast: { name: string; image: string | null }[] = isAni
    ? (ani.data?.characters ?? [])
    : (tm.data?.det?.characters ?? []).slice(0, 8).map((c) => ({ name: c.name, image: c.image_url }));
  const imdb = s.imdbRating ?? tm.data?.ratings?.imdbRating ?? null;
  const rt = s.rottenTomatoes ?? tm.data?.ratings?.rottenTomatoes ?? null;
  const facts = [
    s.category,
    s.source === "tmdb" ? langName(s.originalLanguage) : s.originalLanguage,
    s.year,
    s.episodes ? `${s.episodes} eps` : null,
    s.runtime ? `${s.runtime} min` : null,
    isAni ? ani.data?.studio : tm.data?.ov?.status,
    isAni ? ani.data?.season : tm.data?.ov?.releaseDate,
  ].filter(Boolean);
  const backdrop = s.backdropUrl ?? tm.data?.det?.backdropUrl ?? null;

  const chip = (label: string, val: string, tone: string) => (
    <span key={label} className="badge" style={{ background: "rgba(248,249,250,.06)", color: tone, padding: "6px 10px" }}>
      {label} <b>{val}</b>
    </span>
  );

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        className="border-0 p-0 sm:max-w-[760px] max-h-[90vh] overflow-y-auto"
        style={{ background: "#12131A", color: "#F8F9FA", borderRadius: 18 }}
      >
        <div
          style={{
            height: 150,
            background: backdrop ? `linear-gradient(180deg, rgba(18,19,26,.1), #12131A), url(${backdrop}) center/cover` : "linear-gradient(135deg,#1D2A55,#3A0E16)",
          }}
        />
        <div style={{ padding: "0 22px 22px", marginTop: -70, display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-end", flexWrap: "wrap" }}>
            {s.posterUrl ? (
              <img src={s.posterUrl} alt="" style={{ width: 110, borderRadius: 12, boxShadow: "0 8px 24px rgba(0,0,0,.5)" }} />
            ) : null}
            <div style={{ flex: "1 1 240px", display: "flex", flexDirection: "column", gap: 6 }}>
              <DialogTitle style={{ margin: 0, fontSize: 24, lineHeight: 1.2 }}>{s.title}</DialogTitle>
              <DialogDescription style={{ margin: 0, fontSize: 13, color: "#A8B2C1" }}>{facts.join(" · ")}</DialogDescription>
              {tm.data?.ov?.tagline ? <i style={{ fontSize: 13, color: "#A8B2C1" }}>{tm.data.ov.tagline}</i> : null}
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {s.aiPick ? chip("✨", "AI pick", "#D4AF37") : s.match != null ? chip("Match", `${s.match}%`, "#8FB6FF") : null}
            {s.quality ? chip("Community", `★ ${s.quality.toFixed(1)}`, "#E9C46A") : null}
            {imdb ? chip("IMDb", String(imdb), "#F5C518") : null}
            {rt ? chip("Rotten Tomatoes", String(rt), "#FA320A") : null}
          </div>

          {(s.genres ?? []).length ? (
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {(s.genres ?? []).slice(0, 8).map((g) => (
                <span key={g} className="chip" style={{ cursor: "default" }}>
                  {g}
                </span>
              ))}
            </div>
          ) : null}

          <section>
            <h3 className="lbl" style={{ margin: "0 0 6px", fontSize: 10 }}>
              Synopsis
            </h3>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.6, color: "#E1E6EE", whiteSpace: "pre-line" }}>
              {loading ? "Loading…" : overview || "No synopsis available for this title."}
            </p>
          </section>

          {why ? (
            <section>
              <h3 className="lbl" style={{ margin: "0 0 6px", fontSize: 10, color: "#E63946" }}>
                Why you'll like it
              </h3>
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: "#E1E6EE" }}>{why}</p>
            </section>
          ) : null}

          {cast.length ? (
            <section>
              <h3 className="lbl" style={{ margin: "0 0 8px", fontSize: 10 }}>
                {isAni || tm.data?.det?.animated ? "Characters" : "Cast"}
              </h3>
              <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 4 }}>
                {cast.map((c) => (
                  <div key={c.name} style={{ width: 72, flex: "none", textAlign: "center", fontSize: 11, color: "#A8B2C1" }}>
                    <div
                      style={{
                        width: 72,
                        height: 72,
                        borderRadius: "50%",
                        background: c.image ? `url(${c.image}) center/cover` : "#1B1D27",
                        marginBottom: 4,
                      }}
                    />
                    {c.name}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          <WhereToWatch info={watchInfo} loading={watchLoading} />

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 4 }}>
            <button className="btn btn-p" onClick={onPlan}>
              ＋ Plan to watch
            </button>
            <button className="btn btn-g" onClick={onSeen}>
              Already seen
            </button>
            <button className="btn btn-g" onClick={onSkip}>
              Not interested
            </button>
            {trailer ? (
              <a className="btn btn-g" href={`https://www.youtube.com/watch?v=${trailer}`} target="_blank" rel="noopener noreferrer">
                ▶ Trailer
              </a>
            ) : null}
            {link ? (
              <a className="btn btn-g" href={link} target="_blank" rel="noopener noreferrer">
                More info ↗
              </a>
            ) : null}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
