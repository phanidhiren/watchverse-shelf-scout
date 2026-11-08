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
