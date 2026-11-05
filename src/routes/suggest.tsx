import { createFileRoute } from "@tanstack/react-router";
import SuggestScreen from "@/screens/Suggest";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/suggest")({
  head: () => ({
    meta: [
      { title: "Suggest Me — WATCHVERSE" },
      { name: "description", content: "Pick a mood, language and length and get picks that fit your taste." },
      { property: "og:title", content: "Suggest Me — WATCHVERSE" },
      { property: "og:description", content: "Pick a mood, language and length and get picks that fit your taste." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <SuggestScreen />
    </AuthGate>
  ),
});
