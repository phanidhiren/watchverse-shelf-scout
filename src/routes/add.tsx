import { createFileRoute } from "@tanstack/react-router";
import AddEntryScreen from "@/screens/AddEntry";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [
      { title: "Add entry — WATCHVERSE" },
      { name: "description", content: "Log a movie, series or anime with ratings and notes." },
      { property: "og:title", content: "Add entry — WATCHVERSE" },
      { property: "og:description", content: "Log a movie, series or anime with ratings and notes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AddEntryScreen,
});
