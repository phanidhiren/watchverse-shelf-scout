import { createFileRoute } from "@tanstack/react-router";
import LibraryScreen from "@/screens/Library";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Library — WATCHVERSE" },
      { name: "description", content: "Every title you have logged, filtered and sorted your way." },
      { property: "og:title", content: "Library — WATCHVERSE" },
      { property: "og:description", content: "Every title you have logged, filtered and sorted your way." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <LibraryScreen />
    </AuthGate>
  ),
});
