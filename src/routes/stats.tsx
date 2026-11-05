import { createFileRoute } from "@tanstack/react-router";
import StatsScreen from "@/screens/Stats";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/stats")({
  head: () => ({
    meta: [
      { title: "Stats — WATCHVERSE" },
      { name: "description", content: "Hours watched, rating distribution and genre breakdown." },
      { property: "og:title", content: "Stats — WATCHVERSE" },
      { property: "og:description", content: "Hours watched, rating distribution and genre breakdown." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <StatsScreen />
    </AuthGate>
  ),
});
