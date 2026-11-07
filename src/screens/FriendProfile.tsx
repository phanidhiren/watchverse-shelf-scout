/* A friend's profile: their shared library, top 5 favourite characters, taste match. */
import { Fragment, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  CATEGORIES,
  STATUS_COLOUR,
  accentFor,
  fmtRating,
  metaLine,
  useEntries,
  useSaveEntry,
  type Entry,
} from "@/lib/entries";
import { hallCharacters } from "@/lib/characters";
import { tasteMatch, titleKey, topGenres, useFriends } from "@/lib/social";
import { FriendsSide } from "./FriendsSide";
import "./friends.css";

type Sort = "rating" | "recent" | "az";
const STATUS_FILTERS = ["All", "Completed", "Watching", "Plan to watch", "Dropped"] as const;

function useFriendProfile(id: string | undefined, allowed: boolean) {
  return useQuery({
    queryKey: ["friend-profile", id],
    enabled: !!id && allowed,
    queryFn: async () => {
      const [{ data: p, error: pErr }, { data: rows, error }] = await Promise.all([
        supabase.from("profiles").select("id, display_name, username, avatar_url, visibility").eq("id", id!).maybeSingle(),
        supabase
          .from("entries")
          .select("*")
          .eq("user_id", id!)
          // The owner role can read everything — show only what this friend shares.
          .eq("hidden_from_friends", false)
          .order("updated_at", { ascending: false }),
      ]);
      if (pErr) throw pErr;
      if (error) throw error;
      return { profile: p, entries: (rows ?? []) as Entry[] };
    },
  });
}

export default function FriendProfileScreen({ id }: { id?: string | undefined }) {
  const { data: friendRows = [], isLoading: fLoading } = useFriends();
  const row = friendRows.find((r) => r.status === "accepted" && r.otherId === id);
  const shared = row?.visibility === "friends";
  const { data, isLoading } = useFriendProfile(id, !!row && shared);
  const { data: mine = [] } = useEntries();
  const save = useSaveEntry();

  const [cat, setCat] = useState<string>("All");
  const [status, setStatus] = useState<string>("All");
  const [sort, setSort] = useState<Sort>("rating");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const theirs = data?.entries ?? [];
  const mineByKey = useMemo(() => new Map(mine.map((e) => [titleKey(e), e])), [mine]);
  const tm = useMemo(() => tasteMatch(mine, theirs), [mine, theirs]);
  const top5 = useMemo(() => hallCharacters(theirs).slice(0, 5), [theirs]);
  const genres = useMemo(() => topGenres(theirs, 4), [theirs]);
  const rated = theirs.filter((e) => e.rating != null);
  const avg = rated.length ? (rated.reduce((a, e) => a + Number(e.rating), 0) / rated.length).toFixed(1) : "—";
  const cats = CATEGORIES.filter((c) => theirs.some((e) => e.category === c));

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const out = theirs.filter(
      (e) =>
        (cat === "All" || e.category === cat) &&
        (status === "All" || e.status === status || (status === "Watching" && e.status === "Rewatching")) &&
        (!needle || e.title.toLowerCase().includes(needle)),
    );
    if (sort === "rating") out.sort((a, b) => Number(b.rating ?? -1) - Number(a.rating ?? -1));
    if (sort === "az") out.sort((a, b) => a.title.localeCompare(b.title));
    return out;
  }, [theirs, cat, status, sort, q]);

  const name = data?.profile?.display_name || data?.profile?.username || row?.name || "Friend";
  const first = name.split(" ")[0];

  function addToPlan(e: Entry) {
    save.mutate(
      {
        values: {
          title: e.title,
          external_id: e.external_id,
          source: e.source,
          poster_url: e.poster_url,
          backdrop_url: e.backdrop_url,
          year: e.year,
          category: e.category,
          format: e.format,
          original_language: e.original_language,
          genres: e.genres,
          total_episodes: e.total_episodes,
          runtime_minutes: e.runtime_minutes,
          status: "Plan to watch",
        } as never,
      },
      {
        onSuccess: () => toast.success(`${e.title} added to your Plan to watch`),
        onError: (err: { code?: string; message: string }) =>
          toast.error(err.code === "23505" ? "Already in your library" : "Couldn't add: " + err.message),
      },
    );
  }

  let body: React.ReactNode;
  if (fLoading || (row && shared && isLoading)) {
    body = <div className="wv-skel" style={{ height: "320px", borderRadius: "16px" }} />;
  } else if (!row) {
    body = (
      <div className="glass" style={{ padding: "28px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <h1 className="cz" style={{ margin: 0, fontSize: "28px" }}>Not in your friends</h1>
        <p style={{ margin: 0, color: "#A8B2C1" }}>You can only open the profile of someone who has accepted your friend request.</p>
        <Link to="/friends" className="btn btn-g" style={{ alignSelf: "flex-start" }}>← Back to Friends</Link>
      </div>
    );
  } else if (!shared) {
    body = (
      <div className="glass" style={{ padding: "28px", display: "flex", flexDirection: "column", gap: "12px" }}>
        <h1 className="cz" style={{ margin: 0, fontSize: "28px" }}>{row.name}'s library is private</h1>
        <p style={{ margin: 0, color: "#A8B2C1" }}>
          They can share it with friends from Settings → Privacy → Friends only.
        </p>
        <Link to="/friends" className="btn btn-g" style={{ alignSelf: "flex-start" }}>← Back to Friends</Link>
      </div>
    );
  } else {
    body = (
      <>
        <Link to="/friends" style={{ fontSize: "14px", color: "#8FB6FF", textDecoration: "none" }}>← Friends</Link>

        {/* Header */}
        <div
          className="glass st"
          style={{
            padding: "28px",
            display: "flex",
            flexWrap: "wrap",
            gap: "26px",
            alignItems: "center",
            background:
              "radial-gradient(60% 100% at 90% 0%, rgba(29,78,216,.3), transparent 70%), radial-gradient(50% 100% at 0% 100%, rgba(193,18,31,.3), transparent 70%), rgba(27,29,39,.6)",
          }}
        >
          <span className="av" style={{ width: "92px", height: "92px", fontSize: "34px", overflow: "hidden", background: "linear-gradient(135deg,#C1121F,#1D4ED8)" }}>
            {data?.profile?.avatar_url ? (
              <img src={data.profile.avatar_url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              (name[0] ?? "?").toUpperCase()
            )}
          </span>
          <div style={{ flex: "1 1 260px", display: "flex", flexDirection: "column", gap: "6px", minWidth: 0 }}>
            <span className="lbl" style={{ color: "#E63946" }}>Friend profile</span>
            <h1 className="cz" style={{ margin: 0, fontSize: "36px", fontWeight: 700 }}>{name}</h1>
            <span style={{ fontSize: "14px", color: "#A8B2C1" }}>
              {data?.profile?.username ? `@${data.profile.username} · ` : ""}
              {theirs.length} title{theirs.length === 1 ? "" : "s"} · average {avg}
            </span>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "6px" }}>
              {genres.map((g) => (
                <span key={g} className="chip" style={{ cursor: "default" }}>{g}</span>
              ))}
            </div>
          </div>
          <div style={{ textAlign: "center", display: "flex", flexDirection: "column", gap: "2px" }}>
            <span className="lbl" style={{ fontSize: "10px" }}>Taste match</span>
            <span
              className="bo"
              style={{
                fontSize: "54px",
                lineHeight: 1,
                background: "linear-gradient(90deg, #E63946, #3A86FF)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
                color: "transparent",
              }}
            >
              {tm.score == null ? "—" : `${tm.score}%`}
            </span>
            <span style={{ fontSize: "12px", color: "#A8B2C1" }}>from {tm.pairs.length} titles you both rated</span>
          </div>
        </div>

        {/* Top 5 characters */}
        <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <h2 className="lbl" style={{ margin: 0 }}>{first}'s top 5 characters</h2>
          {top5.length ? (
            <div className="wv-ftop5">
              {top5.map((c, i) => (
                <div key={c.key} className={"wv-fchar" + (i === 0 ? " one" : "")}>
                  <span className="wv-fchar-rank bo">#{i + 1}</span>
                  {c.img ? (
                    <img src={c.img} alt="" loading="lazy" className="wv-img" />
                  ) : (
                    <span className="wv-fchar-ph cz">{c.name[0]}</span>
                  )}
                  <div className="wv-fchar-txt">
                    <b>{c.name}</b>
                    <span>{c.titles[0]?.title ?? ""}</span>
                    <span className="bo" style={{ color: "#D4AF37" }}>♥ {fmtRating(c.score)}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ margin: 0, color: "#A8B2C1", fontSize: "14px" }}>
              {first} hasn't picked favourite characters yet.
            </p>
          )}
        </section>

        {/* Library */}
        <section style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", justifyContent: "space-between" }}>
            <h2 className="lbl" style={{ margin: 0 }}>
              {first}'s library · {list.length}
            </h2>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search their library"
                aria-label="Search their library"
                className="wv-finput"
              />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="wv-finput">
                <option value="rating">Their rating</option>
                <option value="recent">Recently updated</option>
                <option value="az">A–Z</option>
              </select>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            {["All", ...cats].map((c) => (
              <button key={c} className={"chip" + (cat === c ? " on" : "")} onClick={() => setCat(c)} aria-pressed={cat === c}>
                {c}
              </button>
            ))}
            <span style={{ width: "1px", background: "rgba(248,249,250,.12)", margin: "0 4px" }} />
            {STATUS_FILTERS.map((s) => (
              <button key={s} className={"chip b" + (status === s ? " on" : "")} onClick={() => setStatus(s)} aria-pressed={status === s}>
                {s}
              </button>
            ))}
          </div>

          {list.length ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "18px" }}>
              {list.map((e) => {
                const you = mineByKey.get(titleKey(e));
                const isOpen = open === e.id;
                return (
                  <Fragment key={e.id}>
                    <button
                      className="wv-fcard"
                      onClick={() => setOpen(isOpen ? null : e.id)}
                      aria-expanded={isOpen}
                    >
                      <div className="poster hv" style={{ background: `linear-gradient(160deg, ${accentFor(e.title)}, #12131A)` }}>
                        {e.poster_url ? <img src={e.poster_url} alt="" loading="lazy" className="wv-img" /> : null}
                        <div style={{ position: "relative", display: "flex", justifyContent: "space-between", gap: "4px" }}>
                          <span className="badge" style={{ background: "rgba(10,10,15,.75)", color: "#D4AF37" }}>
                            ★ {fmtRating(e.rating)}
                          </span>
                          <span
                            className="badge"
                            style={{ background: "rgba(10,10,15,.75)", color: STATUS_COLOUR[e.status] ?? "#A8B2C1" }}
                          >
                            {e.status}
                          </span>
                        </div>
                      </div>
                      <b style={{ fontSize: "14px", lineHeight: 1.3 }}>{e.title}</b>
                      <span style={{ fontSize: "12px", color: "#A8B2C1" }}>
                        {you ? (you.rating != null ? `You: ${fmtRating(you.rating)}` : `You: ${you.status}`) : metaLine(e)}
                      </span>
                    </button>
                    {isOpen ? (
                      <div className="glass wv-fdetail">
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
                          <div>
                            <b className="cz" style={{ fontSize: "20px" }}>{e.title}</b>
                            <div style={{ fontSize: "13px", color: "#A8B2C1", marginTop: "4px" }}>{metaLine(e)}</div>
                          </div>
                          <div style={{ display: "flex", gap: "18px" }}>
                            <div className="wv-fscore">
                              <span className="lbl" style={{ fontSize: "10px" }}>{first}</span>
                              <b className="bo">{fmtRating(e.rating)}</b>
                            </div>
                            <div className="wv-fscore">
                              <span className="lbl" style={{ fontSize: "10px" }}>You</span>
                              <b className="bo">{you ? fmtRating(you.rating) : "—"}</b>
                            </div>
                          </div>
                        </div>
                        {e.liked_tags?.length || e.disliked_tags?.length ? (
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {(e.liked_tags ?? []).map((t) => (
                              <span key={"l" + t} className="chip" style={{ cursor: "default", minHeight: "30px", fontSize: "12px", borderColor: "rgba(46,204,113,.5)" }}>👍 {t}</span>
                            ))}
                            {(e.disliked_tags ?? []).map((t) => (
                              <span key={"d" + t} className="chip" style={{ cursor: "default", minHeight: "30px", fontSize: "12px", borderColor: "rgba(230,57,70,.5)" }}>👎 {t}</span>
                            ))}
                          </div>
                        ) : null}
                        {e.liked_text ? <p style={{ margin: 0, fontSize: "14px" }}><b style={{ color: "#7CF0A8" }}>Loved: </b>{e.liked_text}</p> : null}
                        {e.disliked_text ? <p style={{ margin: 0, fontSize: "14px" }}><b style={{ color: "#FF9AA2" }}>Didn't love: </b>{e.disliked_text}</p> : null}
                        {!e.liked_text && !e.disliked_text && !e.liked_tags?.length && !e.disliked_tags?.length ? (
                          <p style={{ margin: 0, fontSize: "13px", color: "#A8B2C1" }}>No notes on this one. (Spoiler notes are never shown to friends.)</p>
                        ) : null}
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                          {you ? (
                            <Link to="/title" search={{ id: you.id }} className="btn btn-g">Open in my library</Link>
                          ) : (
                            <button className={"btn btn-p" + (save.isPending ? " wv-busy" : "")} disabled={save.isPending} onClick={() => addToPlan(e)}>
                              + Add to my Plan to watch
                            </button>
                          )}
                        </div>
                      </div>
                    ) : null}
                  </Fragment>
                );
              })}
            </div>
          ) : (
            <p style={{ margin: 0, color: "#A8B2C1" }}>Nothing matches those filters.</p>
          )}
        </section>
      </>
    );
  }

  return (
    <div className="s-friends wv" style={{ minHeight: "100vh", display: "flex", flexWrap: "wrap", alignItems: "stretch" }}>
      <div className="grain" aria-hidden="true"></div>
      <FriendsSide />
      <main
        style={{
          flex: "999 1 560px",
          minWidth: 0,
          position: "relative",
          zIndex: 2,
          padding: "32px 40px 56px",
          display: "flex",
          flexDirection: "column",
          gap: "26px",
          maxWidth: "1200px",
        }}
      >
        {body}
      </main>
    </div>
  );
}
