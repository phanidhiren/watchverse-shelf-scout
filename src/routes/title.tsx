import { createFileRoute } from "@tanstack/react-router";
import TitleDetailScreen from "@/screens/TitleDetail";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/title")({
  head: () => ({
    meta: [
      { title: "Title detail — WATCHVERSE" },
      { name: "description", content: "Ratings, sub-scores and notes for a title." },
      { property: "og:title", content: "Title detail — WATCHVERSE" },
      { property: "og:description", content: "Ratings, sub-scores and notes for a title." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { id?: string } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
  component: () => (
    <AuthGate>
      <TitleDetailScreen />
    </AuthGate>
  ),
});
