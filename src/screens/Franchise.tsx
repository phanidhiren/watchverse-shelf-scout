/* Franchise / universe explorer: search a franchise, see every title in order, what you've watched, what's next. */
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSession } from "@/lib/session";
import { useEntries, fmtRating, STATUS_COLOUR, accentFor } from "@/lib/entries";
import { franchiseSearch } from "@/lib/media.functions";
import { searchAniList } from "@/lib/anilist";
import { matchUniverses, UNIVERSES } from "@/lib/universes";
import { useFranchise, matchLibrary, stateOf, type FItem, type ItemState } from "@/lib/franchise";
import { runImport } from "@/lib/importer";
import { useWatchProviders, WhereToWatch } from "@/components/WhereToWatch";
import { FriendsSide } from "./FriendsSide";
import "./friends.css";

const STATE_LABEL: Record<ItemState, string> = {
  watched: "✓ Watched",
  watching: "Watching",
  planned: "Plan to watch",
  dropped: "Dropped",
  onhold: "On hold",
  none: "",
};
const POPULAR = ["mcu", "xmen", "spiderman", "wizarding", "lcu", "hitverse"];

function useDebounced<T>(v: T, ms = 350) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function SearchPanel({ initialQ }: { initialQ: string }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(initialQ);
  const dq = useDebounced(q.trim());
  const universes = useMemo(() => matchUniverses(dq), [dq]);
  const cols = useQuery({
    queryKey: ["fr-search", dq],
    enabled: dq.length >= 2,
    staleTime: 1000 * 60 * 30,
    queryFn: () => franchiseSearch({ data: { q: dq } }),
  });
  const anime = useQuery({
    queryKey: ["fr-anime", dq],
    enabled: dq.length >= 2,
    staleTime: 1000 * 60 * 30,
    queryFn: () => searchAniList(dq),
  });
  const animeOpts = (anime.data ?? []).filter((a) => a.format !== "Anime film").slice(0, 4);
  const open = (key: string) => navigate({ to: "/franchise", search: { key } });

  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
      <input
        className="inp"
        autoFocus
        placeholder="Search a franchise — Marvel, X-Men, Fast & Furious, HIT, Naruto…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search a franchise"
      />
      {!dq ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          <span className="lbl" style={{ fontSize: "10px" }}>Popular universes</span>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {POPULAR.map((k) => {
              const u = UNIVERSES.find((x) => x.key === k)!;
              return (
                <button key={k} className="chip" onClick={() => open(`u:${k}`)}>
                  {u.name}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          {universes.length ? (
            <Group label="Universes">
              {universes.map((u) => (
                <Option key={u.key} title={u.name} sub={`${u.items.length} titles · ${u.blurb}`} onClick={() => open(`u:${u.key}`)} />
              ))}
            </Group>
          ) : null}
          <Group label="Movie series">
            {cols.isLoading ? <span className="wv-w2w-note">Searching…</span> : null}
            {(cols.data?.options ?? []).map((o) => (
              <Option key={o.key} title={o.name.replace(/\s+Collection$/i, "")} sub="Movie series" img={o.posterUrl} onClick={() => open(o.key)} />
            ))}
            {!cols.isLoading && !(cols.data?.options ?? []).length ? <span className="wv-w2w-note">No movie series found.</span> : null}
          </Group>
          <Group label="Anime franchises">
            {anime.isLoading ? <span className="wv-w2w-note">Searching…</span> : null}
            {animeOpts.map((a) => (
              <Option
                key={a.externalId}
                title={`${a.title} franchise`}
                sub={`Starts from ${a.title}${a.year ? ` (${a.year})` : ""} — sequels, movies & specials`}
                img={a.posterUrl}
                onClick={() => open(`a:${a.externalId.slice(8)}`)}
              />
            ))}
            {!anime.isLoading && !animeOpts.length ? <span className="wv-w2w-note">No anime found.</span> : null}
          </Group>
        </div>
      )}
    </section>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
      <span className="lbl" style={{ fontSize: "10px" }}>{label}</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "10px" }}>{children}</div>
    </div>
  );
}
function Option({ title, sub, img, onClick }: { title: string; sub: string; img?: string | null; onClick: () => void }) {
  return (
    <button className="fr glass" onClick={onClick} style={{ textAlign: "left", color: "#F8F9FA", cursor: "pointer", font: "inherit" }}>
      {img ? (
        <img src={img} alt="" style={{ width: "40px", height: "60px", borderRadius: "6px", objectFit: "cover", flex: "none" }} />
      ) : (
        <span className="av" style={{ background: "linear-gradient(135deg,#C1121F,#1D4ED8)", fontSize: "18px" }}>✦</span>
      )}
      <span style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
        <b style={{ fontSize: "15px" }}>{title}</b>
        <span style={{ fontSize: "12px", color: "#A8B2C1", lineHeight: 1.4 }}>{sub}</span>
      </span>
    </button>
  );
}

function FranchiseView({ fkey }: { fkey: string }) {
  const { user } = useSession();
  const qc = useQueryClient();
  const { data: entries = [] } = useEntries();
  const fr = useFranchise(fkey);
  const [order, setOrder] = useState<"release" | "timeline">("release");
  const [kindF, setKindF] = useState<"all" | "movie" | "tv">("all");
  const [adding, setAdding] = useState(false);

  const items = useMemo(() => {
    const list = (fr.data?.items ?? []).filter((i) => kindF === "all" || (kindF === "movie" ? i.kind === "movie" || /film/i.test(i.format ?? "") : i.kind !== "movie" && !/film/i.test(i.format ?? "")));
    if (order === "timeline" && fr.data?.hasTimeline) return [...list].sort((a, b) => (a.timeline ?? 999) - (b.timeline ?? 999));
    return list;
  }, [fr.data, order, kindF]);
  const matched = useMemo(() => matchLibrary(items, entries), [items, entries]);
  const states = matched.map(stateOf);
  const released = items.map((i, k) => ({ i, k })).filter(({ i }) => !i.upcoming);
  const watchedN = released.filter(({ k }) => states[k] === "watched").length;
  const pct = released.length ? Math.round((100 * watchedN) / released.length) : 0;
  const nextIdx = released.find(({ k }) => states[k] !== "watched" && states[k] !== "dropped")?.k;
  const next = nextIdx != null ? items[nextIdx] : null;
  const toAdd = released.filter(({ k, i }) => states[k] === "none" && i.externalId).map(({ i }) => i);

  const watch = useWatchProviders(
    useMemo(
      () => (next?.externalId ? [{ externalId: next.externalId, title: next.title, year: next.year, kind: next.kind === "anime" ? (next.format ?? "tv") : next.kind }] : []),
      [next],
    ),
  );

  async function addAll(list: FItem[]) {
    if (!user || !list.length) return;
    setAdding(true);
    const rows = list.map((i) => ({
      user_id: user.id,
      title: i.title,
      external_id: i.externalId,
      source: i.kind === "anime" ? "anilist" : "tmdb",
      poster_url: i.posterUrl,
      backdrop_url: i.backdropUrl,
      year: i.year,
      category: i.kind === "anime" ? "Anime" : i.kind === "tv" ? "Series" : "Movie",
      format: i.format,
      original_language: i.originalLanguage,
      genres: i.genres,
      total_episodes: i.episodes,
      runtime_minutes: i.runtime,
      status: "Plan to watch",
    }));
    const r = await runImport(rows as never);
    setAdding(false);
    qc.invalidateQueries({ queryKey: ["entries"] });
    toast.success(`Added ${r.added} to Plan to watch` + (r.dup ? ` · ${r.dup} already in your library` : ""));
  }

  if (fr.isLoading)
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div className="wv-skel" style={{ height: "120px" }} />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "16px" }}>
          {Array.from({ length: 8 }, (_, k) => <div key={k} className="wv-skel" style={{ aspectRatio: "2/3" }} />)}
        </div>
      </div>
    );
  if (fr.isError || !fr.data)
    return (
      <div className="wv-empty">
        <span>Couldn't load that franchise right now.</span>
        <button className="btn btn-g" onClick={() => fr.refetch()}>Try again</button>
      </div>
    );

  const hasBoth = fr.data.items.some((i) => i.kind === "movie" || /film/i.test(i.format ?? "")) && fr.data.items.some((i) => i.kind !== "movie" && !/film/i.test(i.format ?? ""));

  return (
    <>
      <div
        className="glass st"
        style={{
          padding: "26px",
          display: "flex",
          flexWrap: "wrap",
          gap: "22px",
          alignItems: "center",
          background: "radial-gradient(60% 100% at 90% 0%, rgba(29,78,216,.3), transparent 70%), radial-gradient(50% 100% at 0% 100%, rgba(193,18,31,.3), transparent 70%), rgba(27,29,39,.6)",
        }}
      >
        <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: "8px", minWidth: 0 }}>
          <span className="lbl" style={{ color: "#E63946" }}>Franchise</span>
          <h1 className="cz" style={{ margin: 0, fontSize: "34px", fontWeight: 700 }}>{fr.data.name}</h1>
          <span style={{ fontSize: "14px", color: "#A8B2C1" }}>
            You've watched <b style={{ color: "#F8F9FA" }}>{watchedN}</b> of {released.length} released
            {items.length > released.length ? ` · ${items.length - released.length} upcoming` : ""}
          </span>
          <div style={{ height: "8px", borderRadius: "999px", background: "rgba(248,249,250,.08)", overflow: "hidden", maxWidth: "460px" }}>
            <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg,#E63946,#3A86FF)", transition: "width .6s" }} />
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {toAdd.length ? (
            <button className={"btn btn-p" + (adding ? " wv-busy" : "")} disabled={adding} onClick={() => addAll(toAdd)}>
              {adding ? "Adding…" : `+ Add ${toAdd.length} unwatched to Plan to watch`}
            </button>
          ) : (
            <span className="badge" style={{ background: "rgba(46,204,113,.15)", color: "#7CF0A8", padding: "8px 12px" }}>
              {watchedN === released.length && released.length ? "Completed ✓" : "All in your library"}
            </span>
          )}
        </div>
      </div>

      {next ? (
        <section className="glass" style={{ padding: "18px 20px", display: "flex", gap: "18px", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ width: "70px", flex: "none" }} className="poster">
            {next.posterUrl ? <img src={next.posterUrl} alt="" className="wv-img" /> : null}
          </div>
          <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
            <span className="lbl" style={{ fontSize: "10px", color: "#D4AF37" }}>Next up</span>
            <b style={{ fontSize: "18px" }}>{next.title}{next.year ? ` (${next.year})` : ""}</b>
            {next.externalId && next.kind !== "anime" ? (
              <WhereToWatch info={watch.data === null ? null : watch.data?.[next.externalId]} loading={watch.isLoading} />
            ) : null}
          </div>
          {states[nextIdx!] === "none" ? (
            <button className="btn btn-g" disabled={adding} onClick={() => addAll([next])}>+ Plan to watch</button>
          ) : null}
        </section>
      ) : null}

      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
        <button className={"chip" + (order === "release" ? " on" : "")} onClick={() => setOrder("release")}>Release order</button>
        {fr.data.hasTimeline ? (
          <button className={"chip" + (order === "timeline" ? " on" : "")} onClick={() => setOrder("timeline")}>Story / timeline order</button>
        ) : null}
        {hasBoth ? (
          <>
            <span style={{ width: "1px", height: "26px", background: "rgba(248,249,250,.12)", margin: "0 4px" }} />
            {(["all", "movie", "tv"] as const).map((k) => (
              <button key={k} className={"chip b" + (kindF === k ? " on" : "")} onClick={() => setKindF(k)}>
                {k === "all" ? "All" : k === "movie" ? "Movies" : "Series"}
              </button>
            ))}
          </>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "18px" }}>
        {items.map((i, k) => {
          const st = states[k]!;
          const mine = matched[k]!;
          const myRating = mine.find((e) => e.rating != null)?.rating;
          const inner = (
            <>
              <div
                className="poster hv"
                style={{
                  background: `linear-gradient(160deg, ${accentFor(i.title)}, #12131A)`,
                  opacity: st === "watched" ? 1 : i.upcoming ? 0.55 : 0.92,
                  outline: k === nextIdx ? "2px solid #D4AF37" : undefined,
                }}
              >
                {i.posterUrl ? <img src={i.posterUrl} alt="" loading="lazy" className="wv-img" /> : null}
                <div style={{ position: "relative", display: "flex", justifyContent: "space-between", gap: "4px" }}>
                  <span className="badge" style={{ background: "rgba(10,10,15,.78)", color: "#A8B2C1" }}>
                    #{(order === "timeline" && i.timeline) || k + 1}
                  </span>
                  {i.upcoming ? (
                    <span className="badge" style={{ background: "rgba(10,10,15,.78)", color: "#8FB6FF" }}>Upcoming</span>
                  ) : st !== "none" ? (
                    <span className="badge" style={{ background: "rgba(10,10,15,.78)", color: STATUS_COLOUR[mine[0]!.status] ?? "#7CF0A8" }}>
                      {st === "watched" && myRating != null ? `★ ${fmtRating(myRating)}` : STATE_LABEL[st]}
                    </span>
                  ) : null}
                </div>
              </div>
              <b style={{ fontSize: "14px", lineHeight: 1.3 }}>{i.title}</b>
              <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                {[i.year, i.kind === "anime" ? i.format : i.kind === "tv" ? "Series" : "Film"].filter(Boolean).join(" · ")}
              </span>
            </>
          );
          return mine[0] ? (
            <Link key={k} to="/title" search={{ id: mine[0].id }} className="wv-fcard" style={{ textDecoration: "none" }}>
              {inner}
            </Link>
          ) : (
            <div key={k} className="wv-fcard">
              {inner}
              {!i.upcoming && i.externalId ? (
                <button className="mini" style={{ minHeight: "34px" }} disabled={adding} onClick={() => addAll([i])}>+ Plan to watch</button>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

export default function FranchiseScreen({ fkey, q }: { fkey?: string | undefined; q?: string | undefined }) {
  return (
    <div className="s-friends wv" style={{ minHeight: "100vh", display: "flex", flexWrap: "wrap", alignItems: "stretch" }}>
      <div className="grain" aria-hidden="true"></div>
      <FriendsSide active="/suggest" />
      <main
        style={{ flex: "999 1 560px", minWidth: 0, position: "relative", zIndex: 2, padding: "32px 40px 56px", display: "flex", flexDirection: "column", gap: "24px", maxWidth: "1200px" }}
      >
        <div style={{ display: "flex", gap: "14px", alignItems: "center", flexWrap: "wrap" }}>
          <Link to="/suggest" style={{ fontSize: "14px", color: "#8FB6FF", textDecoration: "none" }}>← Suggest Me</Link>
          {fkey ? (
            <Link to="/franchise" search={{}} style={{ fontSize: "14px", color: "#8FB6FF", textDecoration: "none" }}>Search another franchise</Link>
          ) : null}
        </div>
        {fkey ? (
          <FranchiseView fkey={fkey} />
        ) : (
          <>
            <div>
              <span className="lbl" style={{ color: "#3A86FF" }}>Franchises & universes</span>
              <h1 className="cz" style={{ margin: "6px 0 0", fontSize: "34px", fontWeight: 700 }}>Explore a franchise</h1>
            </div>
            <SearchPanel initialQ={q ?? ""} />
          </>
        )}
      </main>
    </div>
  );
}
