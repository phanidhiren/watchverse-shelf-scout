import { createFileRoute } from "@tanstack/react-router";
import AdminScreen from "@/screens/Admin";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Owner admin — WATCHVERSE" },
      { name: "description", content: "Manage invites and members." },
      { property: "og:title", content: "Owner admin — WATCHVERSE" },
      { property: "og:description", content: "Manage invites and members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AuthGate ownerOnly>
      <AdminScreen />
    </AuthGate>
  ),
});
