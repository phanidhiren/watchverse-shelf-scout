import { createFileRoute } from "@tanstack/react-router";
import AuthScreen from "@/screens/Auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — WATCHVERSE" },
      { name: "description", content: "Sign in or join WATCHVERSE with your invite code." },
      { property: "og:title", content: "Sign in — WATCHVERSE" },
      { property: "og:description", content: "Sign in or join WATCHVERSE with your invite code." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthScreen,
});
