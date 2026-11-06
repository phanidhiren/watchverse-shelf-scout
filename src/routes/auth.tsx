import { createFileRoute } from "@tanstack/react-router";
import AuthScreen from "@/screens/Auth";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — WATCHVERSE" },
      { name: "description", content: "Sign in or create your free WATCHVERSE account." },
      { property: "og:title", content: "Sign in — WATCHVERSE" },
      { property: "og:description", content: "Sign in or create your free WATCHVERSE account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { invite?: string; mode?: "signup" } => ({
    ...(typeof search["invite"] === "string" ? { invite: search["invite"] } : {}),
    ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}),
  }),
  component: AuthScreen,
});
