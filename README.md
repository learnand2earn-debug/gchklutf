# NiniAnimeNox (`gchklutf`) — Next.js Edition

Hindi Dubbed **Anime, Movies & Cartoons** Streaming & Download Hub built with **Next.js (App Router + TypeScript)** — 3,261 unique verified playable/downloadable titles (1,803 Anime, 1,053 Movies, 405 Cartoons) with multi-dub/multi-season consolidation, 255 live-verified Watch Online series (with 360p / 480p / 720p / 1080p quality selector), and 118,900+ verified download links with a dedicated Categories section, A-Z paginated index, advanced filters, release schedule, persistent watchlist, full Technical/On-Page/GEO/AEO/Off-Page SEO, and a hidden 24-hour backend auto-sync agent.

## Pages & Routes
- `/` — Homepage (Spotlight Hero Carousel, Quick Filters, **Browse Categories: Anime / Movies / Cartoon**, Trending Rail, Latest Releases, Live Watch Online Showcase, Share Strip, Release Schedule, AEO FAQ)
- `/watch/[id]` — Built-in **NiniAnimeNox** Watch Online player for all 255 verified streaming titles with **360p / 480p / 720p / 1080p** quality selector, season tabs, episode search, prev/next navigation, multi-server selector, reload button, and Watchlist toggle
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
