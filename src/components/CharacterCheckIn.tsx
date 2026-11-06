import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { RatingSlider } from "@/components/RatingSlider";
import {
  castFor,
  checkInQueue,
  dismiss,
  getDismissed,
  mentionedIn,
  useCharacterActions,
  displayName,
  type CastMember,
} from "@/lib/characters";
import { fmtRating, getChars, type Entry } from "@/lib/entries";

/** Tap characters from a title's cast and give each a love score. */
export function CastPicker({
  entry,
  entries,
  onDone,
  footer,
}: {
  entry: Entry;
  entries: Entry[];
  onDone?: () => void;
  footer?: React.ReactNode;
}) {
  const cast = useQuery({
    queryKey: ["cast", entry.source, entry.external_id],
    queryFn: () => castFor(entry),
    staleTime: 1000 * 60 * 60,
  });
  const { addToEntry } = useCharacterActions(entries);
  const already = new Set(getChars(entry).map((c) => c.name));
  const [picked, setPicked] = useState<Record<string, number | null>>({});
  const mentioned = useMemo(() => mentionedIn(entry, cast.data ?? []), [entry, cast.data]);
  const list = (cast.data ?? []).filter((c) => !already.has(c.name));
  const sorted = [...list].sort((a, b) => Number(mentioned.has(b.name)) - Number(mentioned.has(a.name)));
  const startLove = entry.rating == null ? 8 : Number(entry.rating);

  function toggle(c: CastMember) {
    setPicked((p) => {
      const next = { ...p };
      if (c.name in next) delete next[c.name];
      else next[c.name] = startLove;
      return next;
    });
  }
  async function save() {
    const names = Object.keys(picked);
    if (!names.length) {
      toast.error("Tap at least one character, or skip this one.");
      return;
    }
    const picks = names.map((n) => {
      const c = list.find((x) => x.name === n)!;
      return { name: c.name, image_url: c.image_url, source_id: c.source_id, love: picked[n] ?? null };
    });
    try {
      await addToEntry.mutateAsync({ entryId: entry.id, picks });
      toast.success(`${names.length === 1 ? displayName(names[0]!) : names.length + " characters"} added to your Hall`);
      setPicked({});
      onDone?.();
    } catch (e: any) {
      toast.error("Couldn't save: " + (e?.message ?? "error"));
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
      {cast.isLoading ? (
        <div className="wv-cast-grid">
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <div key={k} className="wv-skel" style={{ aspectRatio: "3 / 4" }}></div>
          ))}
        </div>
      ) : null}
      {!cast.isLoading && sorted.length === 0 ? (
        <span style={{ fontSize: "13px", color: "#A8B2C1" }}>
          {already.size ? "You've already picked from this cast." : "Couldn't load the cast for this title."}
        </span>
      ) : null}
      <div className="wv-cast-grid">
        {sorted.map((c) => {
          const on = c.name in picked;
          return (
            <button
              key={c.source_id + c.name}
              type="button"
              className={"wv-cast" + (on ? " on" : "")}
              aria-pressed={on}
              onClick={() => toggle(c)}
            >
              <span className="wv-cast-img">
                {c.image_url ? <img src={c.image_url} alt="" loading="lazy" /> : <span>{c.name[0]}</span>}
                {mentioned.has(c.name) ? <em>You mentioned</em> : null}
                {on ? <b aria-hidden="true">★</b> : null}
              </span>
              <span className="wv-cast-name">{displayName(c.name)}</span>
            </button>
          );
        })}
      </div>
      {Object.keys(picked).length ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          {Object.keys(picked).map((n) => (
            <div key={n} style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              <span className="lbl" style={{ fontSize: "10px" }}>
                How much do you love {displayName(n)}?
              </span>
              <RatingSlider
                compact
                value={picked[n] ?? null}
                onChange={(v) => setPicked((p) => ({ ...p, [n]: v }))}
                label={`Character love for ${displayName(n)}`}
              />
            </div>
          ))}
        </div>
      ) : null}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end" }}>
        {footer}
        <button
          type="button"
          className={"btn btn-p" + (addToEntry.isPending ? " wv-busy" : "")}
          onClick={save}
          disabled={!Object.keys(picked).length || addToEntry.isPending}
        >
          {addToEntry.isPending ? "Saving…" : "Add to my Hall"}
        </button>
      </div>
    </div>
  );
}

/** One question at a time, picked from patterns in the library. */
export function CharacterCheckIn({ entries }: { entries: Entry[] }) {
  const [dismissed, setDismissed] = useState(() => (typeof window === "undefined" ? new Set<string>() : getDismissed()));
  const [skipped, setSkipped] = useState<Set<string>>(new Set());
  const queue = useMemo(() => checkInQueue(entries, dismissed), [entries, dismissed]);
  const pending = queue.filter((q) => !skipped.has(q.id));
  const item = pending[0];
  const { setLove } = useCharacterActions(entries);
  const [love, setLoveValue] = useState<number | null>(null);

  if (!item) return null;
  const skip = () => {
    setSkipped((s) => new Set(s).add(item.id));
    setLoveValue(null);
  };
  const never = () => {
    dismiss(item.id);
    setDismissed(getDismissed());
    setLoveValue(null);
  };
  const footer = (
    <>
      <button type="button" className="btn btn-g" onClick={skip}>
        Skip
      </button>
      <button type="button" className="btn btn-g" onClick={never}>
        Not this one
      </button>
    </>
  );

  return (
    <section className="glass st wv-checkin" aria-label="Character check-in">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <span className="lbl" style={{ color: "#D4AF37" }}>
          ✦ Character check-in · {pending.length} to go
        </span>
        <span style={{ fontSize: "12px", color: "#A8B2C1" }}>Character love ranks your Hall — separate from title ratings</span>
      </div>
      {item.kind === "pick" ? (
        <>
          <h2 className="cz" style={{ margin: "0", fontSize: "24px", fontWeight: 700, lineHeight: 1.3 }}>
            Who stood out in {item.entry.title}?
          </h2>
          <p style={{ margin: "0", fontSize: "14px", color: "#A8B2C1" }}>
            You rated it {fmtRating(item.entry.rating)}. Tap the characters you loved — even if the title wasn't a 10.
          </p>
          <CastPicker key={item.id} entry={item.entry} entries={entries} onDone={skip} footer={footer} />
        </>
      ) : (
        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", alignItems: "center" }}>
          <div className="fig" style={{ width: "120px", height: "170px", flex: "none" }}>
            <div className="in">
              <div className="phf" style={{ flex: "1" }}>
                {item.character.img ? <img className="wv-img" src={item.character.img} alt="" /> : null}
              </div>
            </div>
          </div>
          <div style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <h2 className="cz" style={{ margin: "0", fontSize: "24px", fontWeight: 700, lineHeight: 1.3 }}>
              How much do you love {item.character.name}?
            </h2>
            <p style={{ margin: "0", fontSize: "14px", color: "#A8B2C1" }}>
              {item.character.titles.length > 1
                ? `They're in ${item.character.titles.length} titles you logged: ${item.character.titles.map((t) => t.title).slice(0, 3).join(", ")}${item.character.titles.length > 3 ? "…" : ""}.`
                : `From ${item.character.titles[0]?.title} (you rated it ${fmtRating(item.character.titles[0]?.rating)}).`}
            </p>
            <RatingSlider value={love} onChange={setLoveValue} label={`Character love for ${item.character.name}`} />
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", justifyContent: "flex-end" }}>
              {footer}
              <button
                type="button"
                className={"btn btn-p" + (setLove.isPending ? " wv-busy" : "")}
                disabled={love == null || setLove.isPending}
                onClick={async () => {
                  try {
                    await setLove.mutateAsync({ character: item.character, love });
                    toast.success(`${item.character.name}: ${love?.toFixed(1)}/10 saved`);
                    setLoveValue(null);
                  } catch (e: any) {
                    toast.error("Couldn't save: " + (e?.message ?? "error"));
                  }
                }}
              >
                Save love
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

/** Inline love slider that saves once you stop sliding (not on every step). */
export function LoveEditor({ character, entries }: { character: import("@/lib/characters").HallCharacter; entries: Entry[] }) {
  const { setLove } = useCharacterActions(entries);
  const [draft, setDraft] = useState<number | null>(character.love);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => setDraft(character.love), [character.key, character.love]);
  function change(v: number | null) {
    setDraft(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLove.mutate(
        { character, love: v },
        {
          onSuccess: () => toast.success(v == null ? `Cleared love for ${character.name}` : `${character.name}: ${v.toFixed(1)}/10`),
          onError: (e) => toast.error("Couldn't save: " + e.message),
        },
      );
    }, 700);
  }
  return (
    <div className="glass" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
      <span className="lbl" style={{ fontSize: "10px" }}>
        How much do you love {character.name}?
      </span>
      <RatingSlider compact value={draft} onChange={change} label={`Character love for ${character.name}`} />
    </div>
  );
}
