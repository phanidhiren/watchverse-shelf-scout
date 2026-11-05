import { createFileRoute } from "@tanstack/react-router";
import DashboardScreen from "@/screens/Dashboard";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — WATCHVERSE" },
      { name: "description", content: "Your character showcase, watch stats and what to continue watching." },
      { property: "og:title", content: "Dashboard — WATCHVERSE" },
      { property: "og:description", content: "Your character showcase, watch stats and what to continue watching." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate>
      <DashboardScreen />
    </AuthGate>
  ),
});
