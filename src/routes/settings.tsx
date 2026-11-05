import { createFileRoute } from "@tanstack/react-router";
import SettingsScreen from "@/screens/Settings";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — WATCHVERSE" },
      { name: "description", content: "Privacy, appearance and account settings." },
      { property: "og:title", content: "Settings — WATCHVERSE" },
      { property: "og:description", content: "Privacy, appearance and account settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <SettingsScreen />
    </AuthGate>
  ),
});
