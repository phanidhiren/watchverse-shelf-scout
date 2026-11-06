import { createFileRoute } from "@tanstack/react-router";
import LandingScreen from "@/screens/Landing";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "WATCHVERSE — Every frame you’ve watched, remembered" },
      { name: "description", content: "Free tracker for movies, series and anime — rate 0–10, get picks that know your taste, share with friends and build your Hall of Characters." },
      { property: "og:title", content: "WATCHVERSE — Every frame you’ve watched, remembered" },
      { property: "og:description", content: "Free tracker for movies, series and anime — rate 0–10, get picks that know your taste, share with friends and build your Hall of Characters." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingScreen,
});
