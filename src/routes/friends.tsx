import { createFileRoute } from "@tanstack/react-router";
import FriendsScreen from "@/screens/Friends";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/friends")({
  head: () => ({
    meta: [
      { title: "Friends — WATCHVERSE" },
      { name: "description", content: "Taste match and watch-together plans with friends." },
      { property: "og:title", content: "Friends — WATCHVERSE" },
      { property: "og:description", content: "Taste match and watch-together plans with friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <FriendsScreen />
    </AuthGate>
  ),
});
