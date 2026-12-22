# WATCHVERSE

**Track every movie, series and anime you watch, rate it your way, and get suggestions for what to watch next.**

🔗 **Live app:** https://watchverse-app.lovable.app

## The problem

I watch a lot of movies, series and anime, and my ratings and notes were scattered across apps and memory. I wanted one place that keeps my own ratings, shows what my friends think, and suggests the next thing to watch based on what I actually liked.

## Features

- **Personal library** for movies, series and anime, with season and episode tracking for episodic titles
- **0–10 ratings with decimals** (for example 8.2) and notes on what you liked or didn't
- **Bulk add and import** to log many titles at once, with duplicates skipped
- **Title search and details** from TMDB and AniList, with IMDb ratings from OMDb ("You vs IMDb")
- **Where to watch** in India, from JustWatch data via TMDB
- **Suggestions** based on your own entries, with filters for category, type and language
- **Franchise explorer**: see every title in a universe in order, what you've watched and what's next
- **Friends**: separate profiles, with ratings shared only when both people agree
- **Hall of favourites**: a showcase of your favourite characters
- **Stats** on your watching habits
- **Invite-only sign-up** with single-use codes, plus an owner admin panel

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, TanStack Start / Router, Tailwind CSS, Radix UI |
| Backend | Supabase (Postgres, Auth, Row Level Security) via Lovable Cloud, server functions |
| Data | TMDB, OMDb and AniList APIs |
| Database migrations | Drizzle |

## How it was built

I designed WATCHVERSE myself: I wrote the full design brief (mobile-first plus desktop, invite-only, owner admin panel), made the first design in Claude Design, and built the app with AI-assisted tools (Lovable and Claude) under my direction. I decided the features, the rules (like the rating scale and sharing only by mutual consent).

## Run it locally

```bash
bun install
bun run dev
```

API keys (TMDB, OMDb) and the Supabase service key live in the hosting environment's secrets, never in this repository. The `.env` file holds only Supabase's public publishable key, which is meant to be shipped to the browser.

---

Built by **R. Phani Dhiren** · B.Tech AI & ML, Anurag University · [GitHub](https://github.com/phanidhiren) · [LinkedIn](https://www.linkedin.com/in/phani-dhiren-766816361)
