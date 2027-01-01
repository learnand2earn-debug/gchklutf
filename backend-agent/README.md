# NiniAnimeNox — Hidden Backend Auto-Sync Agent

Backend-only autonomous agent that connects to all active source websites, detects newly released Hindi dubbed anime/movies/episodes every 24 hours, verifies watch & download links, downloads or generates website-matched 2:3 posters, and updates `src/data/` automatically.

**Completely hidden from the public website** — nothing in `backend-agent/` is ever imported by Next.js frontend pages or components.

## Commands

```bash
# Run one full sync cycle + poster generation right now
npm run agent:sync

# Run full sync + live health check & self-repair of existing streams
npm run agent:verify

# Run continuous 24-hour background daemon
npm run agent:daemon

# Preview changes without writing files
node backend-agent/sync-agent.mjs --dry-run
```

## 24-Hour Automated Schedules

1. **Windows Hidden Scheduled Task (runs silently in background every 24h):**
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\backend-agent\install-windows-task.ps1
   ```
   To uninstall:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\backend-agent\uninstall-windows-task.ps1
   ```

2. **GitHub Actions Cloud 24h Cron (optional — runs even when your PC is off):**
   Copy `backend-agent/github-workflow-daily-sync.yml` into `.github/workflows/daily-catalog-sync.yml` in your GitHub repo (runs daily at 03:00 UTC / 08:00 AM PKT and auto-commits new releases + posters to `main`).

## Architecture
- `sources.mjs` — Active registry of WordPress REST APIs (15, including `ToonWorld4All`), Cinejoy Streaming API (1), Blogger Feeds (6), and RSS/Atom Feeds (26), plus skipped/offline site records.
- `link-guard.mjs` — Live DNS verification, dead-host/404 filter, YouTube oEmbed playability verifier, HTML entity decoder, and genre normalizer.
- `poster-engine.mjs` — Downloads & localizes valid remote posters into `public/assets/posters/`, or generates a custom 2:3 Obsidian & Crimson NiniAnimeNox Cinema Poster SVG (`nox-<id>.svg`) when no valid poster exists.
- `sync-agent.mjs` — Atomic catalog updater with lockfile protection, `orderby=modified` + `seenUrlModified` daily episode tracking (automatically detects new daily episodes added to existing ongoing anime posts), cursor state (`state.json`), and daily logs (`logs/sync-YYYY-MM-DD.log`, `logs/latest-report.json`).
