# NiniAnimeNox (`gchklutf`) — Next.js Edition

Hindi Dubbed Anime Streaming & Download Hub built with **Next.js (App Router + TypeScript)** — 370 anime titles, 180 built-in Watch Online series (3,137 episodes), and 1,570+ download links with local posters, A-Z index, advanced filter/search, release schedule, and persistent watchlist.

## Pages & Routes
- `/` — Homepage (Spotlight Hero Carousel, Quick Filters, Trending Rail, Latest Releases, Live Watch Online Showcase, Share Strip, Release Schedule)
- `/watch/[id]` — Built-in **NiniAnimeNox** Watch Online player for all 180 streaming titles (3,137 episodes) with episode search, prev/next navigation, server selector (`NoxPlay`), reload button, and Watchlist toggle
- `/anime/[id]` — Statically generated anime detail pages (all 370 titles) with SEO metadata, Live Watch player button, filterable Download Center, Characters & Voice Actors, Watchlist toggle, Recommended titles, and Community Comments
- `/search` — Server-rendered search & filters (keyword, genre, status, type, studio, year, sort order, Live Watch only) with pagination
- `/az-list` — Complete A-Z alphabetical directory (`All`, `#`, `0-9`, `A–Z`)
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
