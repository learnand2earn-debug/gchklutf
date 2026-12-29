# NiniAnimeNox (`gchklutf`) — Next.js Edition

Hindi Dubbed Anime Streaming & Download Hub built with **Next.js (App Router + TypeScript)** — 370 anime titles, 182 live watch streams, and 1,570+ download links with local posters, A-Z index, advanced filter/search, release schedule, and persistent watchlist.

## Pages & Routes
- `/` — Homepage (Spotlight Hero Carousel, Quick Filters, Trending Rail, Latest Releases, Live Watch Online Showcase, Share Strip, Release Schedule)
- `/anime/[id]` — Statically generated anime detail pages (all 370 titles) with SEO metadata, Live Watch player link, filterable Download Center, Characters & Voice Actors, Watchlist toggle, Recommended titles, and Community Comments
- `/search` — Advanced search & filters (keyword, genre, status, type, studio, year, sort order, Live Watch only) with pagination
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
