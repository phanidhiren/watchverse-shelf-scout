/* Indian OTT plan prices, checked against news reports and plan pages in Nov 2026.
   Prices change often — every place that shows them also says "check the app for today's price".
   To update: edit the numbers below and bump PRICES_CHECKED. */

export const PRICES_CHECKED = "Nov 2026";

export type PlanInfo = {
  /** Shown on the chip, e.g. "from ₹149/mo" */
  from: string;
  /** Shown in the tooltip / expanded list */
  plans: string;
  url: string;
};

const TABLE: { match: RegExp; info: PlanInfo }[] = [
  {
    match: /netflix/i,
    info: {
      from: "from ₹149/mo",
      plans: "Mobile ₹149 · Basic ₹199 · Standard ₹499 · Premium ₹649 per month",
      url: "https://www.netflix.com/in/",
    },
  },
  {
    match: /amazon prime video|prime video/i,
    info: {
      from: "Prime ₹299/mo",
      plans: "Prime ₹299/month or ₹1,499/year · Prime Lite ₹799/year (ads, 1 device)",
      url: "https://www.amazon.in/amazonprime",
    },
  },
  {
    match: /hotstar|jiocinema|jio cinema/i,
    info: {
      from: "from ₹79/mo",
      plans: "Mobile ₹79/month · Super ₹149/month · Premium ₹2,199/year",
      url: "https://www.hotstar.com/in/subscribe",
    },
  },
  {
    match: /crunchyroll/i,
    info: {
      from: "from ₹79/mo",
      plans: "Fan ₹79/month · Mega Fan ₹99/month · Ultimate Fan ₹299/month or ₹999/year",
      url: "https://www.crunchyroll.com/premium",
    },
  },
  {
    match: /sony ?liv/i,
    info: {
      from: "₹399/mo",
      plans: "Premium ₹399/month or ₹1,499/year · Mobile ₹699/year",
      url: "https://www.sonyliv.com/subscription",
    },
  },
  {
    match: /zee ?5/i,
    info: {
      from: "₹149/mo",
      plans: "Premium ₹149/month or ₹799/year · Mobile ₹649/year",
      url: "https://www.zee5.com/myaccount/subscription",
    },
  },
  {
    match: /apple tv/i,
    info: {
      from: "₹99/mo",
      plans: "Apple TV ₹99/month · or in Apple One ₹195/month",
      url: "https://tv.apple.com/in",
    },
  },
];

export function planFor(providerName: string): PlanInfo | null {
  return TABLE.find((t) => t.match.test(providerName))?.info ?? null;
}

/** "Netflix basic with Ads" and "Netflix" are the same service for our purposes. */
export function serviceKey(name: string) {
  return name
    .toLowerCase()
    .replace(/\s+(basic\s+)?with\s+ads$/, "")
    .replace(/\s+(amazon\s+)?channel$/, "")
    .trim();
}

/** Services you can tick under "My apps" on Suggest. */
export const MY_APPS: { key: string; label: string; match: RegExp }[] = [
  { key: "netflix", label: "Netflix", match: /netflix/i },
  { key: "prime", label: "Prime Video", match: /amazon prime video|prime video/i },
  { key: "hotstar", label: "JioHotstar", match: /hotstar|jiocinema|jio cinema/i },
  { key: "crunchyroll", label: "Crunchyroll", match: /crunchyroll/i },
  { key: "sonyliv", label: "Sony LIV", match: /sony ?liv/i },
  { key: "zee5", label: "ZEE5", match: /zee ?5/i },
  { key: "aha", label: "Aha", match: /^aha/i },
  { key: "sunnxt", label: "Sun NXT", match: /sun ?nxt/i },
  { key: "apple", label: "Apple TV", match: /apple tv/i },
  { key: "youtube", label: "YouTube (free)", match: /youtube/i },
];

/** Which of your apps carry this title for free or in the subscription (not rent/buy). */
export function onMyApps(offers: { type: string; name: string }[] | undefined, mine: string[]) {
  if (!offers?.length || !mine.length) return [];
  const apps = MY_APPS.filter((a) => mine.includes(a.key));
  const hits = new Set<string>();
  for (const o of offers) {
    if (o.type === "rent" || o.type === "buy") continue;
    for (const a of apps) if (a.match.test(o.name)) hits.add(a.label);
  }
  return [...hits];
}
