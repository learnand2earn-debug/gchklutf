# NiniAnimeNox (`gchklutf`) — Next.js Edition

Hindi Dubbed **Anime, Movies & Cartoons** Streaming & Download Hub built with **Next.js (App Router + TypeScript)** — 5,132 verified playable/downloadable titles (3,223 Anime, 1,148 Movies, 761 Cartoons), 316 live-verified Watch Online series (7,607 episodes), and 120,164 verified download links with a dedicated Categories section, A-Z paginated index, advanced filters, release schedule, persistent watchlist, full Technical/On-Page/GEO/AEO/Off-Page SEO, and a hidden 24-hour backend auto-sync agent.

## Pages & Routes
- `/` — Homepage (Spotlight Hero Carousel, Quick Filters, **Browse Categories: Anime / Movies / Cartoon**, Trending Rail, Latest Releases, Live Watch Online Showcase, Share Strip, Release Schedule)
- `/watch/[id]` — Built-in **NiniAnimeNox** Watch Online player for all 316 verified streaming titles (7,607 episodes) with episode search, prev/next navigation, multi-server selector, reload button, and Watchlist toggle
- `/anime/[id]` — Anime detail pages with SEO metadata, Live Watch player button, filterable Download Center, Characters & Voice Actors, Watchlist toggle, Recommended titles, and Community Comments
- `/search` — Server-rendered search & filters (keyword, genre, status, type, studio, year, sort order, Live Watch only, Available only) with pagination
- `/az-list` — Paginated A-Z alphabetical directory (`All`, `#`, `0-9`, `A–Z`)
- `/api/search`, `/api/random`, `/api/watchlist` — Lightweight server API routes keeping the client bundle fast
- Legacy `.html` routes (`/index.html`, `/anime.html?id=<id>`, `/search.html`, `/az-list.html`) automatically redirect to their Next.js equivalents.

## Getting Started

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run start
```
