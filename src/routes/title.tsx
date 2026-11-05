import { createFileRoute } from "@tanstack/react-router";
import TitleDetailScreen from "@/screens/TitleDetail";

export const Route = createFileRoute("/title")({
  head: () => ({
    meta: [
      { title: "Title detail — WATCHVERSE" },
      { name: "description", content: "Ratings, sub-scores and notes for a title." },
      { property: "og:title", content: "Title detail — WATCHVERSE" },
      { property: "og:description", content: "Ratings, sub-scores and notes for a title." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TitleDetailScreen,
});
