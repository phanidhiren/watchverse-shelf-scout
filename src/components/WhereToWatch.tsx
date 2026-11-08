/* "Where to watch" for a title: free / free with ads / subscription (with plan prices) / rent / buy.
   Streaming availability comes from JustWatch via TMDB, for India. */
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { watchProviders, type WatchInfo, type WatchOffer } from "@/lib/media.functions";
import { PRICES_CHECKED, planFor, serviceKey } from "@/lib/ottPrices";

export type WatchItem = { externalId: string; title: string; year: number | null; kind: string };

/** One request for a whole list of titles (Suggest shows ~12 at once). */
export function useWatchProviders(items: WatchItem[]) {
  const ids = items.map((i) => i.externalId);
  return useQuery({
    queryKey: ["watch", "IN", ids],
    enabled: ids.length > 0,
    staleTime: 6 * 60 * 60 * 1000,
    queryFn: async () => {
      const r = await watchProviders({ data: { items, region: "IN" } });
      return r.ok ? r.byId : null;
    },
  });
}

const GROUPS: { types: WatchOffer["type"][]; label: string; tone: string }[] = [
  { types: ["free"], label: "Free", tone: "#7CF0A8" },
  { types: ["ads"], label: "Free with ads", tone: "#7CF0A8" },
  { types: ["flatrate"], label: "Subscription", tone: "#8FB6FF" },
  { types: ["rent", "buy"], label: "Rent / buy", tone: "#E9C46A" },
];

function dedupe(offers: WatchOffer[]) {
  const seen = new Set<string>();
  return offers.filter((o) => {
    const k = serviceKey(o.name);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

export function WhereToWatch({ info, loading }: { info: WatchInfo | null | undefined; loading?: boolean }) {
  const [open, setOpen] = useState(false);
  if (loading) return <div className="wv-w2w"><span className="wv-w2w-note">Finding where to watch…</span></div>;
  if (info === null) return null; // TMDB key missing — stay quiet
  const offers = info?.offers ?? [];
  if (!offers.length)
    return (
      <div className="wv-w2w">
        <span className="wv-w2w-note">📺 Not streaming in India right now</span>
      </div>
    );

  const subs = dedupe(offers.filter((o) => o.type === "flatrate"));
  const free = dedupe(offers.filter((o) => o.type === "free" || o.type === "ads"));
  const rentBuy = dedupe(offers.filter((o) => o.type === "rent" || o.type === "buy"));

  // Compact line: cheapest-feeling first (free → subscription → rent/buy).
  const headline = free[0]
    ? `Free on ${free[0].name}`
    : subs[0]
      ? `${subs[0].name}${planFor(subs[0].name) ? ` · ${planFor(subs[0].name)!.from}` : ""}`
      : `Rent / buy on ${rentBuy[0]!.name}`;
  const more = subs.length + free.length + rentBuy.length - 1;

  return (
    <div className="wv-w2w">
      <button type="button" className="wv-w2w-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="wv-w2w-logos">
          {[...free, ...subs, ...rentBuy].slice(0, 4).map((o) =>
            o.logo ? <img key={o.type + o.providerId} src={o.logo} alt="" /> : null,
          )}
        </span>
        <span>
          <b>Where to watch:</b> {headline}
          {more > 0 ? ` · +${more} more` : ""}
        </span>
        <span aria-hidden="true" className="wv-w2w-caret">{open ? "▴" : "▾"}</span>
      </button>
      {open ? (
          <div className="wv-w2w-body">
            {GROUPS.map((g) => {
              const list = dedupe(offers.filter((o) => g.types.includes(o.type)));
              if (!list.length) return null;
              return (
                <div key={g.label} className="wv-w2w-group">
                  <span className="wv-w2w-label" style={{ color: g.tone }}>{g.label}</span>
                  <div className="wv-w2w-list">
                    {list.map((o) => {
                      const plan = o.type === "flatrate" ? planFor(o.name) : null;
                      const kinds = g.label === "Rent / buy"
                        ? [...new Set(offers.filter((x) => serviceKey(x.name) === serviceKey(o.name) && (x.type === "rent" || x.type === "buy")).map((x) => x.type))].join(" / ")
                        : null;
                      return (
                        <div key={o.type + o.providerId} className="wv-w2w-row">
                          {o.logo ? <img src={o.logo} alt="" /> : <span className="wv-w2w-dot" />}
                          <span className="wv-w2w-name">{o.name}</span>
                          <span className="wv-w2w-price">
                            {o.type === "free"
                              ? "Free"
                              : o.type === "ads"
                                ? "Free · ads"
                                : plan
                                  ? <a href={plan.url} target="_blank" rel="noreferrer" title={plan.plans}>{plan.plans}</a>
                                  : o.type === "flatrate"
                                    ? "Subscription · check app for price"
                                    : `${kinds === "rent / buy" ? "Rent or buy" : kinds === "rent" ? "Rent" : "Buy"} · price varies by title`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <span className="wv-w2w-note">
              India · plan prices checked {PRICES_CHECKED}, may have changed ·{" "}
              {info?.link ? (
                <a href={info.link} target="_blank" rel="noreferrer">all options</a>
              ) : null}
              {info?.link ? " · " : ""}availability by JustWatch
            </span>
          </div>
      ) : null}
    </div>
  );
}
