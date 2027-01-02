#!/usr/bin/env node
// Compiles the full NiniAnimeNox catalog (3,262+ titles, streams, collections, posters, logo)
// into ultra-fast sharded mobile assets bundled directly inside the Android APK.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOBILE_ROOT = path.resolve(__dirname, "..");
const WEB_ROOT = path.resolve(MOBILE_ROOT, "..");

const SRC_DATA = path.join(WEB_ROOT, "src", "data");
const SRC_ASSETS = path.join(WEB_ROOT, "public", "assets");
const OUT_PUBLIC = path.join(MOBILE_ROOT, "public");
const OUT_DATA = path.join(OUT_PUBLIC, "data");
const OUT_DETAILS = path.join(OUT_DATA, "details");
const OUT_STREAMS = path.join(OUT_DATA, "streams");
const OUT_ASSETS = path.join(OUT_PUBLIC, "assets");

const DETAIL_SHARDS = 64;
const STREAM_SHARDS = 32;

function ensureCleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function normalizeAssetPath(p) {
  if (!p) return "";
  if (p.startsWith("/assets/")) return `.${p}`;
  return p;
}

console.log("[prepare-data] Loading master catalog from", SRC_DATA);
const animes = JSON.parse(fs.readFileSync(path.join(SRC_DATA, "animes.json"), "utf8"));
const summaries = JSON.parse(fs.readFileSync(path.join(SRC_DATA, "summaries.json"), "utf8"));
const streams = JSON.parse(fs.readFileSync(path.join(SRC_DATA, "streams.json"), "utf8"));
const collections = JSON.parse(fs.readFileSync(path.join(SRC_DATA, "collections.json"), "utf8"));
const redirectsPath = path.join(SRC_DATA, "id-redirects.json");
const redirects = fs.existsSync(redirectsPath)
  ? JSON.parse(fs.readFileSync(redirectsPath, "utf8"))
  : {};

ensureCleanDir(OUT_DATA);
ensureCleanDir(OUT_DETAILS);
ensureCleanDir(OUT_STREAMS);
fs.mkdirSync(path.join(OUT_ASSETS, "img"), { recursive: true });
fs.mkdirSync(path.join(OUT_ASSETS, "fonts"), { recursive: true });
fs.mkdirSync(path.join(OUT_ASSETS, "posters"), { recursive: true });

// 1. Copy branding images & fonts
for (const file of ["logo.svg", "favicon.svg", "fallback.webp", "no_image.svg", "avatar-nox.svg"]) {
  const src = path.join(SRC_ASSETS, "img", file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT_ASSETS, "img", file));
  }
}
for (const font of [
  "chakra-petch-600.woff2",
  "chakra-petch-700.woff2",
  "plus-jakarta-400.woff2",
  "plus-jakarta-500.woff2",
  "plus-jakarta-600.woff2",
  "plus-jakarta-700.woff2",
  "plus-jakarta-800.woff2",
]) {
  const src = path.join(SRC_ASSETS, "fonts", font);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT_ASSETS, "fonts", font));
  }
}

// 2. Copy ONLY posters actively referenced by catalog titles so APK stays lean & fast
const referencedPosters = new Set();
const compactSummaries = summaries.map((s) => {
  if (s.poster && s.poster.startsWith("/assets/posters/")) {
    referencedPosters.add(path.basename(s.poster));
  }
  return {
    id: s.id,
    nt: s.nt,
    en: s.en,
    poster: normalizeAssetPath(s.poster),
    status: s.status,
    type: s.type,
    score: s.score || 0,
    viewsN: s.viewsN || 0,
    views: s.views || "0",
    premiered: s.premiered || "",
    genres: s.genres || [],
    watch: s.watch ? "1" : "",
    dlCount: s.dlCount || 0,
    date: s.date || "",
    dubs: s.dubs || [],
  };
});

let copiedPosters = 0;
let posterBytes = 0;
for (const fname of referencedPosters) {
  const src = path.join(SRC_ASSETS, "posters", fname);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(OUT_ASSETS, "posters", fname));
    posterBytes += fs.statSync(src).size;
    copiedPosters++;
  }
}

// 3. Shard full anime detail objects into 64 fast-loading buckets (~250KB each)
const detailBuckets = Array.from({ length: DETAIL_SHARDS }, () => ({}));
for (const a of animes) {
  const shard = a.id % DETAIL_SHARDS;
  detailBuckets[shard][a.id] = {
    id: a.id,
    nt: a.nt,
    en: a.en,
    english: a.english || a.en,
    native: a.native || "",
    poster: normalizeAssetPath(a.poster),
    rating: a.rating || "",
    status: a.status,
    type: a.type,
    dur: a.dur || "",
    views: a.views || "0",
    score: a.score || 0,
    premiered: a.premiered || "",
    aired: a.aired || "",
    eps: a.eps,
    genres: a.genres || [],
    studios: a.studios || [],
    dubs: a.dubs || [],
    watch: a.watch ? "1" : "",
    dlCount: a.dlCount || 0,
    date: a.date || "",
    synopsis: a.synopsis || "",
    overview: a.overview || [],
    downloads: a.downloads || [],
  };
}
for (let i = 0; i < DETAIL_SHARDS; i++) {
  fs.writeFileSync(path.join(OUT_DETAILS, `${i}.json`), JSON.stringify(detailBuckets[i]));
}

// 4. Shard streams into 32 fast-loading buckets
const streamBuckets = Array.from({ length: STREAM_SHARDS }, () => ({}));
for (const [idStr, stream] of Object.entries(streams)) {
  const id = parseInt(idStr, 10);
  if (!Number.isFinite(id)) continue;
  const shard = id % STREAM_SHARDS;
  streamBuckets[shard][id] = stream;
}
for (let i = 0; i < STREAM_SHARDS; i++) {
  fs.writeFileSync(path.join(OUT_STREAMS, `${i}.json`), JSON.stringify(streamBuckets[i]));
}

// 5. Write compact index, collections, redirects, and facet metadata
const genreCounts = new Map();
let animeCount = 0;
let movieCount = 0;
let cartoonCount = 0;
let watchCount = 0;

for (const s of compactSummaries) {
  if (s.type === "MOVIE") movieCount++;
  else if (s.type === "Cartoon") cartoonCount++;
  else animeCount++;
  if (s.watch) watchCount++;
  for (const g of s.genres) {
    genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
  }
}

const topGenres = [...genreCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .map(([name, count]) => ({ name, count }));

const meta = {
  builtAt: new Date().toISOString(),
  totalTitles: compactSummaries.length,
  animeCount,
  movieCount,
  cartoonCount,
  watchCount,
  totalDownloads: animes.reduce((sum, a) => sum + (a.dlCount || 0), 0),
  totalStreamEpisodes: Object.values(streams).reduce(
    (sum, st) => sum + (st.episodes?.length || 0),
    0
  ),
  detailShards: DETAIL_SHARDS,
  streamShards: STREAM_SHARDS,
  genres: topGenres,
};

fs.writeFileSync(path.join(OUT_DATA, "summaries.json"), JSON.stringify(compactSummaries));
fs.writeFileSync(path.join(OUT_DATA, "collections.json"), JSON.stringify(collections));
fs.writeFileSync(path.join(OUT_DATA, "redirects.json"), JSON.stringify(redirects));
fs.writeFileSync(path.join(OUT_DATA, "meta.json"), JSON.stringify(meta));

console.log(
  `[prepare-data] Ready: ${meta.totalTitles} titles (${animeCount} Anime, ${movieCount} Movies, ${cartoonCount} Cartoon), ${watchCount} streams, ${meta.totalDownloads} download links, ${copiedPosters} posters (${(posterBytes / 1024 / 1024).toFixed(2)} MB).`
);
