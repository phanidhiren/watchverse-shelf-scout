import { createFileRoute } from "@tanstack/react-router";
import HallScreen from "@/screens/Hall";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/hall")({
  head: () => ({
    meta: [
      { title: "Hall of Characters — WATCHVERSE" },
      { name: "description", content: "Your favourite characters as collectible figure cards." },
      { property: "og:title", content: "Hall of Characters — WATCHVERSE" },
      { property: "og:description", content: "Your favourite characters as collectible figure cards." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <HallScreen />
    </AuthGate>
  ),
});
