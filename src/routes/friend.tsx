import { createFileRoute } from "@tanstack/react-router";
import FriendProfileScreen from "@/screens/FriendProfile";
import { AuthGate } from "@/lib/session";

export const Route = createFileRoute("/friend")({
  head: () => ({
    meta: [
      { title: "Friend profile — WATCHVERSE" },
      { name: "description", content: "A friend's shared library and favourite characters." },
      { property: "og:title", content: "Friend profile — WATCHVERSE" },
      { property: "og:description", content: "A friend's shared library and favourite characters." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (search: Record<string, unknown>): { id?: string } =>
    typeof search["id"] === "string" ? { id: search["id"] } : {},
  component: FriendRoute,
});

function FriendRoute() {
  const { id } = Route.useSearch();
  return (
    <AuthGate>
      <FriendProfileScreen id={id} />
    </AuthGate>
  );
}
