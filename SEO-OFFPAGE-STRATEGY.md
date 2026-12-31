# NiniAnimeNox — Off-Page SEO, GEO & AEO Ranking Playbook

All technical, on-page, Core Web Vitals, structured data (JSON-LD), AEO (FAQ/Answer Engine), GEO (`/llms.txt`), and RSS syndication (`/feed.xml`) foundations are built directly into the Next.js codebase. Use this checklist after deploying to your live domain (`NEXT_PUBLIC_SITE_URL`) to maximize top-page rankings and off-page authority.

## 1. Search Engine Verification & Instant Indexing
1. Set environment variable `NEXT_PUBLIC_SITE_URL=https://your-live-domain.com` in Vercel / hosting settings so canonicals, OpenGraph, `sitemap.xml`, `robots.txt`, `llms.txt`, and `feed.xml` all resolve to your live domain.
2. **Google Search Console:**
   - Verify domain via DNS TXT record.
   - Submit `https://your-live-domain.com/sitemap.xml` and `https://your-live-domain.com/feed.xml`.
   - Use URL Inspection to request immediate indexing of `/`, `/search?watch=1`, `/search?type=Hindi%20Dubbed%20Anime`, `/search?type=MOVIE`, `/search?type=Cartoon`, and top 10 trending `/watch/[id]` pages.
3. **Bing Webmaster Tools & IndexNow (Powers Bing + ChatGPT Search + DuckDuckGo):**
   - Import verified site from Google Search Console.
   - Generate an IndexNow key, place `<key>.txt` in `public/`, and set `INDEXNOW_KEY=<key>` so `backend-agent/seo-ping.mjs` notifies Bing & IndexNow within seconds of every 24h auto-sync.

## 2. Automated Off-Page Social Syndication (Zero Manual Effort)
- Connect your live RSS feed (`https://your-live-domain.com/feed.xml`) to:
  - **Telegram Channel Bot** (IFTTT / Make / n8n): Auto-posts every newly synced Hindi dubbed episode/movie with rich OpenGraph poster card (`?utm_source=telegram&utm_medium=social`).
  - **X (Twitter) & Pinterest Boards:** Auto-pin anime posters linking back to `/anime/[id]` (Pinterest drives massive long-tail anime image search traffic).
  - **Facebook Page & WhatsApp Channels:** Share weekly "Top 10 Hindi Dubbed Releases" digests.

## 3. High-Authority Backlinks & Brand Entity Signals (GEO + Off-Page)
- **Reddit & Quora Community Participation:** Answer genuine questions (*"Where to watch Solo Leveling / Demon Slayer in Hindi dubbed?"*) in `r/AnimeIndia`, `r/indiananime`, and Quora with helpful comparisons linking to specific episode/detail pages.
- **YouTube Shorts / Instagram Reels:** Post 15–30s Hindi dubbed anime release updates & schedule recaps with your brand name (`NiniAnimeNox`) in bio/pinned comment to build **branded search demand** (one of Google's strongest ranking signals).
- **Web Directories & Link Profiles:** List your brand entity consistently (`NiniAnimeNox — Hindi Dubbed Anime, Movies & Cartoons`) on Crunchbase/Linktree/GitHub/About.me/Product directories and add their profile URLs to `sameAs` in `src/lib/seo.ts`.
- **AI Search / GEO Citations:** Keep `/llms.txt` and homepage factual counts up to date (handled automatically on every build) so Perplexity, Gemini, ChatGPT Search, and Claude cite NiniAnimeNox accurately when users ask for Hindi dubbed anime hubs.
