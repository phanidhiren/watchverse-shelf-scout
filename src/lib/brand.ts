/*
 * Brand details used in share messages.
 * Once the Instagram page is live, put the handle here (without the @),
 * e.g. INSTA_HANDLE = "watchverse.app" — it then appears in every share.
 */
export const INSTA_HANDLE = "";

export const INSTA_URL = INSTA_HANDLE ? `https://instagram.com/${INSTA_HANDLE}` : "";

export function shareMessage(siteUrl: string) {
  const get = INSTA_HANDLE
    ? `Sign-up is invite-only — get your invite code on Instagram: @${INSTA_HANDLE} (${INSTA_URL})`
    : "Sign-up is invite-only — ask me for an invite code.";
  return `I track every movie, series & anime I watch on WATCHVERSE 🎬 — ratings, favourite characters, where to watch, and what my friends are watching.\n\n${get}\n\n${siteUrl}`;
}
