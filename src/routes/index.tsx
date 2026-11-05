import { createFileRoute } from "@tanstack/react-router";
import LandingScreen from "@/screens/Landing";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WATCHVERSE — Every frame you’ve watched, remembered" },
      { name: "description", content: "Invite-only tracker for movies, series and anime with ratings, suggestions and a Hall of Characters." },
      { property: "og:title", content: "WATCHVERSE — Every frame you’ve watched, remembered" },
      { property: "og:description", content: "Invite-only tracker for movies, series and anime with ratings, suggestions and a Hall of Characters." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingScreen,
});
