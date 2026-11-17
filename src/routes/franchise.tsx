import { createFileRoute } from "@tanstack/react-router";
import FranchiseScreen from "@/screens/Franchise";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/franchise")({
  head: () => ({
    meta: [
      { title: "Franchises — WATCHVERSE" },
      { name: "description", content: "Explore a franchise or universe: every title in order, what you've watched and what's next." },
      { property: "og:title", content: "Franchises — WATCHVERSE" },
      { property: "og:description", content: "Every title in a franchise, in order, with your progress." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { key?: string; q?: string } => ({
    ...(typeof search["key"] === "string" ? { key: search["key"] } : {}),
    ...(typeof search["q"] === "string" ? { q: search["q"] } : {}),
  }),
  component: FranchiseRoute,
});

function FranchiseRoute() {
  const { key, q } = Route.useSearch();
  return (
    <AuthGate>
      <FranchiseScreen fkey={key} q={q} />
    </AuthGate>
  );
}
