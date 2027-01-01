#!/usr/bin/env node
// Hidden Backend Auto-Sync Agent for NiniAnimeNox
// Runs strictly on the backend (CLI / 24h daemon / Windows Task Scheduler / GitHub Actions).
// Never imported or exposed anywhere on the public frontend website.

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import {
  WP_SOURCES,
  CINEJOY_SOURCE,
  BLOGGER_SOURCES,
  RSS_SITEMAP_SOURCES,
} from "./sources.mjs";
import {
  UA,
  cleanGenres,
  cleanText,
  decodeHtml,
  extractVerifiedDownloads,
  extractVerifiedYouTubeEmbeds,
  isValidDownloadUrl,
  isYouTubePlayable,
  normTitleKey,
  seasonToken,
  stripTags,
} from "./link-guard.mjs";
import {
  ensureWebsitePoster,
  generateThemeMatchedPoster,
} from "./poster-engine.mjs";
import { getBlockReason, classifyCategory } from "./content-policy.mjs";
import { pingIndexNow } from "./seo-ping.mjs";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "src/data");
const AGENT_DIR = path.join(ROOT, "backend-agent");
const LOGS_DIR = path.join(AGENT_DIR, "logs");
const STATE_PATH = path.join(AGENT_DIR, "state.json");
const LOCK_PATH = path.join(AGENT_DIR, ".sync.lock");

fs.mkdirSync(LOGS_DIR, { recursive: true });

const args = new Set(process.argv.slice(2));
const DRY_RUN = args.has("--dry-run");
const VERIFY_EXISTING = args.has("--verify");
const REPAIR_POSTERS = args.has("--repair-posters");
const AUTO_REBUILD = args.has("--rebuild");
const limitArg = [...args].find((a) => a.startsWith("--limit="));
const SITE_LIMIT = limitArg ? parseInt(limitArg.split("=")[1], 10) : Infinity;

const todayStr = new Date().toISOString().slice(0, 10);
const logFile = path.join(LOGS_DIR, `sync-${todayStr}.log`);

function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try {
    fs.appendFileSync(logFile, line + "\n");
  } catch {}
}

function acquireLock() {
  if (fs.existsSync(LOCK_PATH)) {
    const stat = fs.statSync(LOCK_PATH);
    const ageMs = Date.now() - stat.mtimeMs;
    if (ageMs < 2 * 60 * 60 * 1000) {
      log("Another sync agent run is already active (lockfile exists). Exiting.");
      process.exit(0);
    }
    fs.unlinkSync(LOCK_PATH);
  }
  fs.writeFileSync(LOCK_PATH, String(process.pid));
}

function releaseLock() {
  try {
    if (fs.existsSync(LOCK_PATH)) fs.unlinkSync(LOCK_PATH);
  } catch {}
}

function writeJsonAtomic(filePath, data, pretty = false) {
  const tmp = `${filePath}.tmp`;
  fs.writeFileSync(tmp, pretty ? JSON.stringify(data, null, 2) + "\n" : JSON.stringify(data));
  fs.renameSync(tmp, filePath);
}

async function fetchSafe(url, timeoutMs = 15000, accept = "*/*") {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent": UA,
        Accept: accept,
        "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
      },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, url: res.url, text };
  } catch (e) {
    return { ok: false, status: 0, url, text: "", error: String(e?.message || e) };
  } finally {
    clearTimeout(timer);
  }
}

async function runPool(items, concurrency, fn) {
  const out = new Array(items.length);
  let i = 0;
  async function worker() {
    while (i < items.length) {
      const idx = i++;
      try {
        out[idx] = await fn(items[idx], idx);
      } catch (e) {
        out[idx] = { error: String(e) };
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return out;
}

function extractMetaPoster(html, baseUrl) {
  for (const re of [
    /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i,
    /<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i,
    /<img[^>]+class=["'][^"']*(?:wp-post-image|poster|thumb)[^"']*["'][^>]+src=["']([^"']+)["']/i,
  ]) {
    const m = re.exec(html);
    if (m && m[1]) {
      try {
        return new URL(decodeHtml(m[1]).trim(), baseUrl).href;
      } catch {}
    }
  }
  return "";
}

function extractMetaDescription(html) {
  for (const re of [
    /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i,
    /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i,
  ]) {
    const m = re.exec(html);
    if (m && m[1]) return cleanText(m[1]).slice(0, 1200);
  }
  return "";
}

function isJunkTitle(title) {
  const t = cleanText(title);
  if (t.length < 3) return true;
  return /^(page not found|home|contact|about|dmca|privacy|disclaimer|all movies list|latest episodes|popular hindi dubbed)/i.test(t);
}

function cleanDisplayTitle(rawTitle, isMovie) {
  let t = cleanText(rawTitle)
    // Strip any trailing pipe release metadata ("| EP-09 Added", "| Complete Season Pack", "|| Watch in Highest Quality")
    .replace(/\s*\|.*$/g, "")
    // Strip comma-duplicated SEO suffix ("Suzume Movie Hindi Subbed, Suzume Movie")
    .replace(/,\s*[^,]{6,}$/, (m) =>
      /(hindi|subbed|dubbed|movie|download|episodes?|season)/i.test(m) ? "" : m
    )
    .replace(/\s*\{[^}]*\}/g, "")
    .replace(/\s*\[[^\]]*(?:hindi|tamil|telugu|malayalam|bengali|english|japanese|eng|jap|multi|dual|480p|720p|1080p|hevc|esub|dub|sub|web-dl|bluray|complete|ongoing|episode|updated)[^\]]*\]/gi, "")
    .replace(/\s*\([^)]*(?:hindi|tamil|telugu|english|japanese|multi[\s-]?audio|dual[\s-]?audio|480p|720p|1080p|dubbed|subbed|web-dl|bluray|esub)[^)]*\)/gi, "")
    .replace(/\b(?:multi[\s-]?audio|dual[\s-]?audio|hindi[\s-]?dubbed|hindi[\s-]?dub|hindi[\s-]?subbed|hindi[\s-]?sub|in hindi|watch online free|watch online|watch in highest quality|full movie download|free download|donload|download|480p|720p|1080p|2160p|4k|hd|web[\s-]?dl|bluray|blu[\s-]?ray|hdtv|hevc|10bit|x264|x265|ddp?\d(?:\.\d)?|2\s*different\s*dubs|esub|esubs|uncut|unrated|all episodes?|complete series|complete season pack|season pack|\d+-\d+\s*episodes?|episodes?|dubbed|subbed)\b/gi, " ")
    .replace(/\s*[,&/|–—-]+\s*$/g, "")
    .replace(/\s+\bin\s*$/i, "")
    .replace(/\s*[,&/|–—-]+\s*$/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (!isMovie) {
    // Strip trailing "Season X" or "2nd Season" from canonical series display name (1 Anime = 1 Card)
    const stripped = t
      .replace(/\s*[-:–—]?\s*(?:(?:1st|2nd|3rd|\d+th)\s*season|(?:season|s)\s*\d+)\s*$/i, "")
      .replace(/\s*[,&/|–—-]+\s*$/g, "")
      .trim();
    if (stripped.length >= 3) t = stripped;
  }
  return t.length >= 3 ? t : cleanText(rawTitle);
}

// ============================================================
// ADAPTER 1: WordPress REST API Sites (15 sites incl. ToonWorld4All)
// Uses orderby=modified so newly added daily episodes on existing ongoing
// anime posts are detected and merged automatically!
// ============================================================
async function syncWordPressSite(site, seenUrlModified) {
  const records = [];
  for (const ep of site.endpoints) {
    const url = `${site.origin}/wp-json/wp/v2/${ep.base}?per_page=25&orderby=modified&order=desc&_embed`;
    const r = await fetchSafe(url, 15000, "application/json");
    if (!r.ok) continue;
    let posts;
    try {
      posts = JSON.parse(r.text);
    } catch {
      continue;
    }
    if (!Array.isArray(posts)) continue;

    for (const p of posts) {
      const link = p.link || "";
      const modStamp = p.modified || p.date || "";
      if (!link) continue;
      // Skip only if we already processed this exact URL at this exact modified timestamp!
      if (seenUrlModified[link] && seenUrlModified[link] === modStamp) continue;
      const title = cleanText(stripTags(p.title?.rendered || ""));
      if (isJunkTitle(title)) continue;

      const html = p.content?.rendered || "";
      const excerpt = cleanText(stripTags(p.excerpt?.rendered || ""));
      const synopsis = (excerpt.length > 40 ? excerpt : cleanText(stripTags(html))).slice(0, 1200);

      let poster = "";
      const media = p._embedded?.["wp:featuredmedia"]?.[0];
      if (media?.source_url) poster = media.source_url;
      if (!poster) {
        const imgM = /<img[^>]+src=["']([^"']+)["']/i.exec(html);
        if (imgM) poster = imgM[1];
      }

      const rawTerms = [];
      for (const group of p._embedded?.["wp:term"] || []) {
        for (const term of group || []) {
          if (term?.name) rawTerms.push(term.name);
        }
      }

      const dlLinks = await extractVerifiedDownloads(html, link);
      const ytEpisodes = await extractVerifiedYouTubeEmbeds(html);

      const hasSeasonOrEp = /season\s*\d+|(?:1st|2nd|3rd|\d+th)\s*season|episode\s*\d+|\bep[\s-]?\d+|\d+-\d+\s*episodes?/i.test(
        title
      );
      const termSuggestsMovie = rawTerms.some((t) => /\bmovies?\b/i.test(t));
      const isMovie =
        ep.kind === "movie" ||
        (!hasSeasonOrEp &&
          (/\bmovie\b/i.test(title) ||
            termSuggestsMovie ||
            (/\(\d{4}\)/.test(title) && dlLinks.length <= 4 && ytEpisodes.length === 0)));

      const dubTag = /crunchyroll/i.test(title)
        ? "Crunchyroll Hindi Dub"
        : /sony\s*yay/i.test(title)
        ? "Sony YAY! Hindi Dub"
        : /hungama/i.test(title)
        ? "Hungama TV Dub"
        : /cartoon\s*network/i.test(title)
        ? "Cartoon Network Dub"
        : /disney/i.test(title)
        ? "Disney Hindi Dub"
        : /netflix/i.test(title)
        ? "Netflix Hindi Dub"
        : /fan\s*dub/i.test(title)
        ? "Fan Dubbed"
        : /multi[\s-]?audio/i.test(title)
        ? "Multi-Audio (Hindi)"
        : /dual[\s-]?audio/i.test(title)
        ? "Dual-Audio (Hindi)"
        : /hindi\s*sub/i.test(title) && !/hindi\s*dub/i.test(title)
        ? "Hindi Subbed"
        : "Official Hindi Dub";

      const seasonMatch = title.match(/\bseason\s*(\d+)\b/i);
      const packLabel = seasonMatch
        ? `[${site.name}] Season ${seasonMatch[1]} Download Links`
        : `[${site.name}] Download Links`;

      records.push({
        sourceId: site.id,
        sourceName: site.name,
        sourceUrl: link,
        modifiedStamp: modStamp,
        title: cleanDisplayTitle(title, isMovie),
        rawTitle: title,
        slug: p.slug || "",
        poster,
        synopsis,
        genres: cleanGenres(rawTerms),
        type: isMovie ? "MOVIE" : ep.typeLabel || "Hindi Dubbed Anime",
        status: isMovie
          ? "Movie"
          : /\bongoing\b/i.test(title)
          ? "Ongoing"
          : "Completed",
        year: (String(p.date || "").match(/\d{4}/) || [])[0] || "",
        date: p.modified || p.date || new Date().toISOString(),
        dub: dubTag,
        downloads: dlLinks.length
          ? [{ label: packLabel, dub: dubTag, links: dlLinks }]
          : [],
        episodes: ytEpisodes,
      });
    }
  }
  return records;
}

// ============================================================
// ADAPTER 2: Cinejoy Streaming API (#25)
// ============================================================
async function syncCinejoy(seenUrls) {
  const records = [];
  for (const cat of CINEJOY_SOURCE.categories) {
    const r = await fetchSafe(
      `${CINEJOY_SOURCE.origin}/x/cat?slug=${cat}&page=1`,
      15000,
      "application/json"
    );
    if (!r.ok) continue;
    let json;
    try {
      json = JSON.parse(r.text);
    } catch {
      continue;
    }
    const cards = (json.cards || []).slice(0, 20);
    for (const c of cards) {
      if (!c.id || !c.title) continue;
      const slug = `${c.id}-${c.slug || String(c.title).toLowerCase().replace(/[^a-z0-9]+/g, "-")}`.replace(/-+$/, "");
      const pageUrl = `${CINEJOY_SOURCE.origin}/title/${slug}`;
      if (seenUrls.has(pageUrl)) continue;

      const isMovie = c.type === "movie" || cat.includes("movie");
      let episodes = [];

      if (isMovie) {
        episodes = [
          {
            number: 1,
            label: "Full Movie",
            key: "1",
            servers: CINEJOY_SOURCE.movieServers.map((s) => ({
              name: s.name,
              url: s.build(c.id),
              type: "embed",
            })),
          },
        ];
      } else {
        // Fetch detail page to read season/episode count
        const det = await fetchSafe(pageUrl, 15000, "text/html");
        const seasonOpts = det.ok
          ? [...det.text.matchAll(/<option[^>]*data-eps="(\d+)"[^>]*>/gi)].map(
              (m) => parseInt(m[1], 10) || 0
            )
          : [];
        const epCount = Math.min(seasonOpts[0] || 12, 100);
        for (let e = 1; e <= epCount; e++) {
          episodes.push({
            number: e,
            label: `Episode ${e}`,
            key: String(e),
            servers: CINEJOY_SOURCE.tvServers.map((s) => ({
              name: s.name,
              url: s.build(c.id, 1, e),
              type: "embed",
            })),
          });
        }
      }

      const rawGenres = Array.isArray(c.genres)
        ? c.genres
        : String(c.genres || "").split("|");

      records.push({
        sourceId: CINEJOY_SOURCE.id,
        sourceName: CINEJOY_SOURCE.name,
        sourceUrl: pageUrl,
        title: cleanText(c.title),
        slug,
        poster: c.poster || "",
        synopsis: cleanText(c.overview || "").slice(0, 1200),
        genres: cleanGenres(rawGenres),
        type: isMovie ? "MOVIE" : "Hindi Dubbed Anime",
        status: isMovie ? "Movie" : "Completed",
        year: String(c.year || ""),
        score: typeof c.rating === "number" ? c.rating : 0,
        date: new Date().toISOString(),
        downloads: [],
        episodes,
      });
    }
  }
  return records;
}

// ============================================================
// ADAPTER 3: Blogger JSON Feeds (6 sites)
// ============================================================
async function syncBloggerSite(site, seenUrls) {
  const records = [];
  const r = await fetchSafe(
    `${site.origin}/feeds/posts/default?alt=json&max-results=20`,
    15000,
    "application/json"
  );
  if (!r.ok) return records;
  let data;
  try {
    data = JSON.parse(r.text);
  } catch {
    return records;
  }
  for (const entry of data?.feed?.entry || []) {
    const link = (entry.link || []).find((l) => l.rel === "alternate")?.href || "";
    if (!link || seenUrls.has(link)) continue;
    const title = cleanText(entry.title?.$t || "");
    if (isJunkTitle(title)) continue;

    const html = entry.content?.$t || entry.summary?.$t || "";
    const poster =
      (entry["media$thumbnail"]?.url || "").replace(/\/s\d+(-c)?\//, "/s640/") ||
      extractMetaPoster(html, link);
    const categories = (entry.category || []).map((c) => c.term).filter(Boolean);
    const dlLinks = await extractVerifiedDownloads(html, link);
    const ytEpisodes = await extractVerifiedYouTubeEmbeds(html);
    const isMovie = /\bmovie\b/i.test(title) && !/season\s*\d+|episode\s*\d+/i.test(title);

    records.push({
      sourceId: site.id,
      sourceName: site.name,
      sourceUrl: link,
      title,
      slug: "",
      poster,
      synopsis: cleanText(stripTags(html)).slice(0, 1200),
      genres: cleanGenres(categories),
      type: isMovie ? "MOVIE" : "Hindi Dubbed Anime",
      status: isMovie ? "Movie" : "Completed",
      year: (String(entry.published?.$t || "").match(/\d{4}/) || [])[0] || "",
      date: entry.published?.$t || new Date().toISOString(),
      downloads: dlLinks.length
        ? [{ label: `[${site.name}] Download Links`, links: dlLinks }]
        : [],
      episodes: ytEpisodes,
    });
  }
  return records;
}

// ============================================================
// ADAPTER 4: RSS / Atom Feeds (26 sites)
// ============================================================
async function syncRssSite(site, seenUrls) {
  const records = [];
  const r = await fetchSafe(site.feed, 12000, "application/xml,text/xml,*/*");
  if (!r.ok || !/<(rss|feed|rdf)/i.test(r.text.slice(0, 1200))) return records;

  const items = [];
  for (const m of r.text.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)) {
    const block = m[1];
    const title = cleanText(
      stripTags((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "")
    );
    const link = cleanText(
      (block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || ""
    );
    const pubDate = cleanText(
      (block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || ""
    );
    const content =
      (block.match(/<content:encoded[^>]*>([\s\S]*?)<\/content:encoded>/i) || [])[1] ||
      (block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] ||
      "";
    const cats = [...block.matchAll(/<category[^>]*>([\s\S]*?)<\/category>/gi)].map(
      (c) => cleanText(stripTags(c[1]))
    );
    if (title && link && !seenUrls.has(link) && !isJunkTitle(title)) {
      items.push({ title, link, pubDate, content, cats });
    }
    if (items.length >= 10) break;
  }

  for (const it of items) {
    let html = decodeHtml(it.content.replace(/^<!\[CDATA\[|\]\]>$/g, ""));
    let poster = extractMetaPoster(html, it.link);
    let dlLinks = await extractVerifiedDownloads(html, it.link);
    let ytEpisodes = await extractVerifiedYouTubeEmbeds(html);

    // If feed only had summary, fetch full article page for poster + links
    if (!poster || (dlLinks.length === 0 && ytEpisodes.length === 0)) {
      const page = await fetchSafe(it.link, 12000, "text/html");
      if (page.ok) {
        if (!poster) poster = extractMetaPoster(page.text, it.link);
        if (dlLinks.length === 0) dlLinks = await extractVerifiedDownloads(page.text, it.link);
        if (ytEpisodes.length === 0) ytEpisodes = await extractVerifiedYouTubeEmbeds(page.text);
        if (!html || html.length < 60) html = extractMetaDescription(page.text);
      }
    }

    const isMovie = /\bmovie\b/i.test(it.title) && !/season\s*\d+|episode\s*\d+/i.test(it.title);
    const parsedDate = Date.parse(it.pubDate)
      ? new Date(Date.parse(it.pubDate)).toISOString()
      : new Date().toISOString();

    records.push({
      sourceId: site.id,
      sourceName: site.name,
      sourceUrl: it.link,
      title: it.title,
      slug: "",
      poster,
      synopsis: cleanText(stripTags(html)).slice(0, 1200),
      genres: cleanGenres(it.cats),
      type: isMovie ? "MOVIE" : "Hindi Dubbed Anime",
      status: isMovie ? "Movie" : "Completed",
      year: (parsedDate.match(/\d{4}/) || [])[0] || "",
      date: parsedDate,
      downloads: dlLinks.length
        ? [{ label: `[${site.name}] Download Links`, links: dlLinks }]
        : [],
      episodes: ytEpisodes,
    });
  }
  return records;
}

// ============================================================
// SELF-HEALING VERIFIER (--verify)
// ============================================================
async function verifyExistingStreams(animes, summaries, streams) {
  let repairedStreams = 0;
  let repairedEpisodes = 0;
  const animeById = new Map(animes.map((a) => [a.id, a]));
  const summaryById = new Map(summaries.map((s) => [s.id, s]));

  // Verify YouTube embeds in existing streams
  const ytEntries = [];
  for (const [id, st] of Object.entries(streams)) {
    for (const ep of st.episodes || []) {
      for (const srv of ep.servers || []) {
        const m = /youtube\.com\/embed\/([\w-]{11})/.exec(srv.url || "");
        if (m) ytEntries.push({ id, vid: m[1] });
      }
    }
  }
  const uniqueVids = [...new Set(ytEntries.map((x) => x.vid))];
  const deadVids = new Set();
  await runPool(uniqueVids, 15, async (vid) => {
    const ok = await isYouTubePlayable(vid);
    if (!ok) deadVids.add(vid);
  });

  if (deadVids.size > 0) {
    for (const [id, st] of Object.entries(streams)) {
      const keptEps = [];
      for (const ep of st.episodes || []) {
        const keptSrvs = (ep.servers || []).filter((srv) => {
          const m = /youtube\.com\/embed\/([\w-]{11})/.exec(srv.url || "");
          return !(m && deadVids.has(m[1]));
        });
        if (keptSrvs.length > 0) {
          ep.servers = keptSrvs;
          keptEps.push(ep);
        } else {
          repairedEpisodes++;
        }
      }
      if (keptEps.length > 0) {
        st.episodes = keptEps;
      } else {
        delete streams[id];
        repairedStreams++;
        const numId = parseInt(id, 10);
        if (animeById.has(numId)) animeById.get(numId).watch = "";
        if (summaryById.has(numId)) summaryById.get(numId).watch = "";
      }
    }
  }

  return { checkedYouTube: uniqueVids.length, repairedStreams, repairedEpisodes };
}

// ============================================================
// MAIN EXECUTION
// ============================================================
async function main() {
  acquireLock();
  const startedAt = new Date().toISOString();
  log(`=== NiniAnimeNox Hidden Backend Sync Agent Started (dryRun=${DRY_RUN}, verify=${VERIFY_EXISTING}, repairPosters=${REPAIR_POSTERS}) ===`);

  try {
    const animesPath = path.join(DATA_DIR, "animes.json");
    const summariesPath = path.join(DATA_DIR, "summaries.json");
    const streamsPath = path.join(DATA_DIR, "streams.json");
    const collectionsPath = path.join(DATA_DIR, "collections.json");

    const animes = JSON.parse(fs.readFileSync(animesPath, "utf8"));
    const summaries = JSON.parse(fs.readFileSync(summariesPath, "utf8"));
    const streams = JSON.parse(fs.readFileSync(streamsPath, "utf8"));
    const collections = JSON.parse(fs.readFileSync(collectionsPath, "utf8"));

    let state = { lastRun: null, seenUrls: [], seenUrlModified: {}, runs: 0 };
    if (fs.existsSync(STATE_PATH)) {
      try {
        state = JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
      } catch {}
    }

    // Build deduplication indexes from existing catalog + state
    const seenUrls = new Set(state.seenUrls || []);
    const seenUrlModified = { ...(state.seenUrlModified || {}) };
    const animeById = new Map();
    const summaryById = new Map();
    const usedSlugs = new Set();
    const exactIndex = new Map();
    const baseIndex = new Map();

    for (const a of animes) {
      animeById.set(a.id, a);
      for (const s of a.sources || []) {
        if (s.url) seenUrls.add(s.url);
      }
    }
    for (const s of summaries) {
      summaryById.set(s.id, s);
      if (s.slug) usedSlugs.add(s.slug);
      const season = seasonToken(s.en, s.nt, s.slug);
      const movie = s.type === "MOVIE" || s.status === "Movie";
      for (const b of new Set([
        normTitleKey(s.en),
        normTitleKey(s.nt),
        normTitleKey((s.slug || "").replace(/-/g, " ")),
      ].filter(Boolean))) {
        const fk = `${b}§${season}§${movie ? "M" : "T"}`;
        if (!exactIndex.has(fk)) exactIndex.set(fk, s.id);
        if (!baseIndex.has(b)) baseIndex.set(b, []);
        baseIndex.get(b).push({ id: s.id, season, movie });
      }
    }

    let nextId = Math.max(...summaries.map((s) => s.id), ...animes.map((a) => a.id)) + 1;

    function findExistingId(title, slug, url, movie) {
      const b = normTitleKey(title);
      if (!b) return null;
      const season = seasonToken(title, slug, url);
      const fk = `${b}§${season}§${movie ? "M" : "T"}`;
      if (exactIndex.has(fk)) return exactIndex.get(fk);
      const cands = baseIndex.get(b);
      if (!cands || !cands.length) return null;
      const sameType = cands.filter((c) => c.movie === movie);
      const pool = sameType.length ? sameType : cands;
      // Always merge same TV anime (different seasons or dubbing companies) into ONE entry
      if (!movie) return pool[0].id;
      const exactSeason = pool.find((c) => c.season && season && c.season === season);
      if (exactSeason) return exactSeason.id;
      return pool[0].id;
    }

    // 1. Poll all active source websites
    const wpList = WP_SOURCES.slice(0, SITE_LIMIT);
    const blList = BLOGGER_SOURCES.slice(0, SITE_LIMIT);
    const rssList = RSS_SITEMAP_SOURCES.slice(0, SITE_LIMIT);

    log(`Polling ${wpList.length} WordPress APIs, Cinejoy API, ${blList.length} Blogger feeds, and ${rssList.length} RSS feeds...`);

    const [wpResults, cinejoyRecords, bloggerResults, rssResults] = await Promise.all([
      runPool(wpList, 5, (s) => syncWordPressSite(s, seenUrlModified)),
      syncCinejoy(seenUrls),
      runPool(blList, 4, (s) => syncBloggerSite(s, seenUrls)),
      runPool(rssList, 6, (s) => syncRssSite(s, seenUrls)),
    ]);

    const incoming = [
      ...wpResults.flatMap((x) => (Array.isArray(x) ? x : [])),
      ...(Array.isArray(cinejoyRecords) ? cinejoyRecords : []),
      ...bloggerResults.flatMap((x) => (Array.isArray(x) ? x : [])),
      ...rssResults.flatMap((x) => (Array.isArray(x) ? x : [])),
    ];

    log(`Discovered ${incoming.length} fresh candidate items across connected sources.`);

    // 2. Merge new items & enrich existing titles
    let createdCount = 0;
    let enrichedCount = 0;
    let newStreamsCount = 0;
    let newDownloadsCount = 0;
    let postersGenerated = 0;
    const newlyCreatedIds = [];
    const enrichedWithNewContentIds = [];

    for (const rec of incoming) {
      if (rec.sourceUrl) {
        seenUrls.add(rec.sourceUrl);
        if (rec.modifiedStamp) {
          seenUrlModified[rec.sourceUrl] = rec.modifiedStamp;
        }
      }
      // Enforce content policy: block poems, Indian-made cartoons, Hentai/18+, and fake/live-action entries
      if (getBlockReason({ ...rec, title: rec.rawTitle || rec.title })) continue;

      rec.type = classifyCategory(rec);
      if (rec.type === "MOVIE") rec.status = "Movie";

      const movie = rec.type === "MOVIE" || rec.status === "Movie";
      const existingId = findExistingId(rec.title, rec.slug, rec.sourceUrl, movie);

      if (existingId) {
        const anime = animeById.get(existingId);
        const summary = summaryById.get(existingId);
        if (!anime || !summary) continue;

        let changed = false;
        let addedContent = false;
        // Merge new downloads
        if (rec.downloads && rec.downloads.length > 0) {
          const existingUrls = new Set(
            (anime.downloads || []).flatMap((p) => (p.links || []).map((l) => l.url))
          );
          for (const pack of rec.downloads) {
            const fresh = (pack.links || []).filter((l) => l.url && !existingUrls.has(l.url));
            if (fresh.length > 0) {
              for (const l of fresh) existingUrls.add(l.url);
              const packDub = pack.dub || rec.dub || "Official Hindi Dub";
              anime.downloads = [
                ...(anime.downloads || []),
                { label: pack.label, dub: packDub, links: fresh },
              ];
              anime.dubs = [...new Set([...(anime.dubs || []), packDub])];
              summary.dubs = anime.dubs;
              if (rec.date && (!anime.date || rec.date > anime.date)) {
                anime.date = rec.date;
                anime.modified = rec.date;
                summary.date = rec.date;
              }
              newDownloadsCount += fresh.length;
              changed = true;
              addedContent = true;
            }
          }
          if (changed) {
            const totalDl = (anime.downloads || []).reduce(
              (sum, p) => sum + (p.links?.length || 0),
              0
            );
            anime.dlCount = totalDl;
            summary.dlCount = totalDl;
          }
        }

        // Add watch stream if previously missing
        if (rec.episodes && rec.episodes.length > 0 && !streams[String(existingId)]) {
          streams[String(existingId)] = {
            title: summary.en || summary.nt,
            episodes: rec.episodes,
          };
          anime.watch = `/watch/${existingId}`;
          summary.watch = `/watch/${existingId}`;
          newStreamsCount++;
          changed = true;
          addedContent = true;
        }

        // Track provenance
        if (rec.sourceId && !(anime.sources || []).some((s) => s.siteId === rec.sourceId)) {
          anime.sources = [
            ...(anime.sources || []),
            { siteId: rec.sourceId, name: rec.sourceName, url: rec.sourceUrl || "" },
          ];
          changed = true;
        }

        if (changed) enrichedCount++;
        if (addedContent) enrichedWithNewContentIds.push(existingId);
        continue;
      }

      // For brand-new titles, require at least a watch stream OR verified download links
      // so the catalog only grows with genuinely playable/downloadable content!
      const hasPlayable =
        (rec.episodes && rec.episodes.length > 0) ||
        (rec.downloads && rec.downloads.some((p) => (p.links || []).length > 0));
      if (!hasPlayable) continue;

      const id = nextId++;
      let slug = (rec.slug || rec.title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 90);
      if (!slug || slug.length < 2) slug = `title-${id}`;
      if (usedSlugs.has(slug)) slug = `${slug}-${id}`;
      usedSlugs.add(slug);

      let nt = rec.title;
      if (rec.type === "Hindi Dubbed Anime" && !/hindi|dub/i.test(nt)) {
        nt = `${nt} (Hindi Dubbed)`;
      }

      // Download & localize poster OR generate website-matched NiniAnimeNox SVG poster!
      const draftAnime = {
        id,
        nt,
        en: rec.title,
        type: rec.type,
        status: rec.status,
        premiered: rec.year || "",
        aired: rec.year || "",
        genres: rec.genres || [],
      };
      const localPoster = DRY_RUN
        ? rec.poster || `/assets/posters/nox-${id}.svg`
        : await ensureWebsitePoster(draftAnime, rec.poster);
      if (localPoster.includes(`/nox-${id}.svg`)) postersGenerated++;

      const dlCount = (rec.downloads || []).reduce((sum, p) => sum + (p.links?.length || 0), 0);
      const watch = rec.episodes && rec.episodes.length > 0 ? `/watch/${id}` : "";

      const overview = [
        { label: "Type", value: rec.type, links: [rec.type] },
        { label: "Status", value: rec.status, links: [rec.status] },
        { label: "Episodes", value: rec.episodes?.length ? String(rec.episodes.length) : movie ? "1" : "N/A", links: [] },
        { label: "Premiered", value: rec.year || "", links: [] },
        { label: "Genre", value: (rec.genres || []).join(" "), links: rec.genres || [] },
        { label: "Language", value: "Hindi", links: [] },
        { label: "Source", value: rec.sourceName, links: [] },
      ].filter((row) => (row.value && row.value.trim()) || (row.links && row.links.length));

      const summary = {
        id,
        slug,
        nt,
        en: rec.title,
        poster: localPoster,
        rating: "",
        status: rec.status,
        statuses: [rec.status],
        type: rec.type,
        dur: "",
        views: "0",
        viewsN: 0,
        score: rec.score || 0,
        premiered: rec.year || "",
        aired: rec.year || "",
        genres: rec.genres || [],
        studios: [],
        dubs: [rec.dub || "Official Hindi Dub"],
        watch,
        dlCount,
        date: rec.date || startedAt,
      };

      const item = {
        ...summary,
        eps: rec.episodes?.length || (movie ? 1 : undefined),
        native: "",
        english: rec.title,
        synonyms: "",
        producers: [],
        licensors: [],
        synopsis:
          rec.synopsis ||
          `${rec.title} — Hindi dubbed ${movie ? "movie" : "anime"} added automatically from ${rec.sourceName}.`,
        overview,
        downloads: rec.downloads || [],
        chars: [],
        comments: [],
        modified: rec.date || startedAt,
        sources: [{ siteId: rec.sourceId, name: rec.sourceName, url: rec.sourceUrl || "" }],
      };

      animes.push(item);
      summaries.push(summary);
      animeById.set(id, item);
      summaryById.set(id, summary);
      newlyCreatedIds.push(id);

      const b = normTitleKey(rec.title);
      if (b) {
        const st = seasonToken(rec.title, slug, rec.sourceUrl);
        exactIndex.set(`${b}§${st}§${movie ? "M" : "T"}`, id);
        if (!baseIndex.has(b)) baseIndex.set(b, []);
        baseIndex.get(b).push({ id, season: st, movie });
      }

      if (watch) {
        streams[String(id)] = { title: rec.title, episodes: rec.episodes };
        newStreamsCount++;
      }
      newDownloadsCount += dlCount;
      createdCount++;
    }

    // 3. Upgrade any existing fallback.webp posters with custom website-matched posters!
    let upgradedFallbackPosters = 0;
    if (REPAIR_POSTERS && !DRY_RUN) {
      for (const a of animes) {
        if (!a.poster || a.poster.endsWith("fallback.webp")) {
          const gen = generateThemeMatchedPoster(a);
          a.poster = gen;
          const s = summaryById.get(a.id);
          if (s) s.poster = gen;
          upgradedFallbackPosters++;
        }
      }
      log(`Upgraded ${upgradedFallbackPosters} fallback posters with custom NiniAnimeNox cinema posters.`);
    }

    // 4. Optional live stream verification
    let verifyStats = null;
    if (VERIFY_EXISTING && !DRY_RUN) {
      log("Running live health verification on existing streams...");
      verifyStats = await verifyExistingStreams(animes, summaries, streams);
      log(`Stream verification done: ${JSON.stringify(verifyStats)}`);
    }

    // 5. Surface newly created items & ongoing titles with fresh daily episodes in homepage "Latest"
    const updatedLatestIds = [...new Set([...newlyCreatedIds, ...enrichedWithNewContentIds])];
    if (updatedLatestIds.length > 0) {
      const mergedLatest = [...updatedLatestIds, ...(collections.latest || [])];
      collections.latest = [...new Set(mergedLatest)].slice(0, 60);
    }

    const totalChanges =
      createdCount +
      enrichedCount +
      upgradedFallbackPosters +
      (verifyStats?.repairedStreams || 0) +
      (verifyStats?.repairedEpisodes || 0);

    // 6. Save atomically
    if (!DRY_RUN) {
      if (totalChanges > 0) {
        writeJsonAtomic(animesPath, animes, false);
        writeJsonAtomic(summariesPath, summaries, false);
        writeJsonAtomic(streamsPath, streams, false);
        writeJsonAtomic(collectionsPath, collections, true);
        log(`Catalog JSON updated cleanly (totalChanges=${totalChanges}).`);
      } else {
        log("Catalog already up-to-date — no JSON rewrite needed.");
      }

      // Persist agent cursor state (cap seenUrls to last 60,000 for speed)
      const trimmedSeen = [...seenUrls].slice(-60000);
      const trimmedModEntries = Object.entries(seenUrlModified).slice(-30000);
      writeJsonAtomic(
        STATE_PATH,
        {
          lastRun: startedAt,
          runs: (state.runs || 0) + 1,
          seenUrls: trimmedSeen,
          seenUrlModified: Object.fromEntries(trimmedModEntries),
        },
        false
      );
    }

    const report = {
      startedAt,
      finishedAt: new Date().toISOString(),
      dryRun: DRY_RUN,
      sourcesChecked: {
        wordpress: wpList.length,
        cinejoy: 1,
        blogger: blList.length,
        rss: rssList.length,
      },
      discoveredCandidates: incoming.length,
      createdTitles: createdCount,
      enrichedTitles: enrichedCount,
      newStreams: newStreamsCount,
      newDownloads: newDownloadsCount,
      postersGenerated,
      upgradedFallbackPosters,
      verifyStats,
      catalogTotals: {
        titles: summaries.length,
        streams: Object.keys(streams).length,
        streamEpisodes: Object.values(streams).reduce((a, s) => a + (s.episodes?.length || 0), 0),
        downloadLinks: animes.reduce((a, x) => a + (x.dlCount || 0), 0),
      },
    };

    writeJsonAtomic(path.join(LOGS_DIR, "latest-report.json"), report, true);
    log(`=== Sync Complete: ${JSON.stringify(report)} ===`);

    if (!DRY_RUN && updatedLatestIds.length > 0) {
      const changedPaths = [
        "/",
        "/search?orderby=date",
        ...updatedLatestIds.slice(0, 50).map((id) => `/anime/${id}`),
      ];
      const pingRes = await pingIndexNow(changedPaths);
      log(`SEO IndexNow ping: ${JSON.stringify(pingRes)}`);
    }

    if (AUTO_REBUILD && !DRY_RUN && totalChanges > 0) {
      log("Changes detected — running production rebuild (npm run build)...");
      execSync("npm run build", { cwd: ROOT, stdio: "inherit" });
      log("Production rebuild complete.");
    }
  } finally {
    releaseLock();
  }
}

main().catch((err) => {
  log(`FATAL ERROR: ${err?.stack || err}`);
  releaseLock();
  process.exit(1);
});
