# NiniAnimeNox (`gchklutf`) — Next.js Edition

Hindi Dubbed Anime & Cartoon Streaming & Download Hub built with **Next.js (App Router + TypeScript)** — 13,495 titles, 455 built-in Watch Online series (7,923 episodes), and 123,453 verified download links with A-Z paginated index, advanced filter/search, release schedule, and persistent watchlist.

## Pages & Routes
- `/` — Homepage (Spotlight Hero Carousel, Quick Filters, Trending Rail, Latest Releases, Live Watch Online Showcase, Share Strip, Release Schedule)
- `/watch/[id]` — Built-in **NiniAnimeNox** Watch Online player for all 455 streaming titles (7,923 episodes) with episode search, prev/next navigation, multi-server selector, reload button, and Watchlist toggle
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
