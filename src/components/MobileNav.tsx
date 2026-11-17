/* Phone-only chrome: a slim top bar (logo + credit) and a bottom tab bar.
   Hidden above 760px, where each screen's own sidebar is used instead. */
import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { useFriends } from "@/lib/social";

type Item = { to: string; label: string; icon: string };

const ICONS: Record<string, string> = {
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z",
  suggest: "M12 3l2.2 5.3L20 9l-4.4 3.9L17 19l-5-3-5 3 1.4-6.1L4 9l5.8-.7z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  hall: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3",
  stats: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  friends: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M17 11a3 3 0 1 0 0-6M22 21v-1a5 5 0 0 0-4-4.9",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
  admin: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
};

function Icon({ name, size = 22 }: { name: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const MAIN: Item[] = [
  { to: "/dashboard", label: "Home", icon: "home" },
  { to: "/library", label: "Library", icon: "library" },
  { to: "/suggest", label: "Suggest", icon: "suggest" },
];

export function MobileNav({ isOwner, avatarUrl, initial }: { isOwner: boolean; avatarUrl?: string | null; initial?: string | undefined }) {
  const path = useLocation({ select: (l) => l.pathname });
  const [open, setOpen] = useState(false);
  const { data: friends = [] } = useFriends();
  const pending = friends.filter((r) => r.status === "pending" && r.incoming).length;

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const more: Item[] = [
    { to: "/franchise", label: "Franchises", icon: "suggest" },
    { to: "/hall", label: "Hall of Characters", icon: "hall" },
    { to: "/stats", label: "Stats", icon: "stats" },
    { to: "/friends", label: "Friends", icon: "friends" },
    { to: "/settings", label: "Settings", icon: "settings" },
    ...(isOwner ? [{ to: "/admin", label: "Owner admin", icon: "admin" }] : []),
  ];
  const moreActive = more.some((m) => path.startsWith(m.to));
  const tab = (it: Item) => (
    <Link key={it.to} to={it.to} className={"wv-tab" + (path.startsWith(it.to) ? " on" : "")}
      aria-current={path.startsWith(it.to) ? "page" : undefined}>
      <Icon name={it.icon} />
      <span>{it.label}</span>
    </Link>
  );

  return (
    <>
      <header className="wv-mtop">
        <Link to="/dashboard" className="wv-mlogo">
          WATCHVERSE
          <small className="wv-by">by <b>R. Phani Dhiren</b></small>
        </Link>
        <Link to="/settings" className="wv-mavatar" aria-label="Settings">
          {avatarUrl ? <img src={avatarUrl} alt="" /> : (initial || "?").toUpperCase()}
        </Link>
      </header>

      <nav className="wv-mbar" aria-label="Main">
        {tab(MAIN[0]!)}
        {tab(MAIN[1]!)}
        <Link to="/add" className={"wv-tab wv-tab-add" + (path.startsWith("/add") ? " on" : "")} aria-label="Add entry">
          <b>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"
              strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </b>
          <span>Add</span>
        </Link>
        {tab(MAIN[2]!)}
        <button type="button" className={"wv-tab" + (moreActive || open ? " on" : "")} onClick={() => setOpen((o) => !o)}
          aria-expanded={open} aria-controls="wv-more">
          <Icon name="more" />
          <span>More</span>
          {pending > 0 && <i className="wv-dot">{pending}</i>}
        </button>
      </nav>

      {open && (
        <div className="wv-sheet-bg" onClick={() => setOpen(false)}>
          <div id="wv-more" className="wv-sheet" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="wv-sheet-grip" />
            {more.map((m) => (
              <Link key={m.to} to={m.to} role="menuitem" className={"wv-sheet-item" + (path.startsWith(m.to) ? " on" : "")}>
                <Icon name={m.icon} />
                <span>{m.label}</span>
                {m.to === "/friends" && pending > 0 && <i className="wv-dot">{pending}</i>}
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
