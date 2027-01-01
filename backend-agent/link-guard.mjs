// Hidden Backend Auto-Sync Agent — Link Guard, Sanitizer & Genre Normalizer
import dns from "node:dns/promises";

export const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const BLOCKED_DOWNLOAD_HOSTS = new Set([
  "yournewdomain.com",
  "swift.multiquality.click",
  "www.hindisubbedacademy.in",
  "hindisubbedacademy.in",
  "embedpk.net",
  "asurasever.cloud",
  "toonhub4u.me",
  "epdexx.com",
  "las.epdexx.com",
  "aas.epdexx.com",
  "tapeadvertisement.com",
  "streamtape.com",
  "lordsbot.njdex.link",
  "asurabot.njdex.link",
  "multi.njdex.link",
  "shoomotairt.net",
  "new3.filepress.store",
  "new6.filepress.store",
  "workerdrive.com",
  "hubcloud.foo",
  "d-s.io",
  "dood.cx",
  "hsalinks.co.in",
  "njslinks.store",
]);

const BLOCKED_EMBED_HOSTS = new Set(["vidbolt.xyz"]);

const BLOCKED_URL_PATTERNS = [
  /^https?:\/\/(www\.)?toonhub4u\.com\/redirect\//i,
  /facebook\.com|twitter\.com\/intent|x\.com\/intent|pinterest\.|reddit\.com\/submit|blogger\.com\/comment/i,
  /\b(dmca|privacy-policy|privacy|cookie-policy|contact-us|about-us|disclaimer|terms-of-service)\b/i,
  /\.(css|js|png|jpe?g|webp|gif|svg|ico|woff2?)(\?|$)/i,
];

const dnsCache = new Map();
const ytCache = new Map();

export async function isHostResolvable(hostname) {
  const h = hostname.toLowerCase();
  if (!h.includes(".")) return false;
  if (BLOCKED_DOWNLOAD_HOSTS.has(h) || h.endsWith(".epdexx.com")) return false;
  if (dnsCache.has(h)) return dnsCache.get(h);
  try {
    await dns.lookup(h);
    dnsCache.set(h, true);
    return true;
  } catch (e) {
    const ok = !(e?.code === "ENOTFOUND" || e?.code === "EAI_NONAME");
    dnsCache.set(h, ok);
    return ok;
  }
}

export async function isValidDownloadUrl(rawUrl, { checkDns = true } = {}) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return false;
  if (BLOCKED_URL_PATTERNS.some((re) => re.test(url))) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (!host.includes(".")) return false;
  if (BLOCKED_DOWNLOAD_HOSTS.has(host) || host.endsWith(".epdexx.com")) return false;
  // Reject homepage-only scraped footer/navbar links
  if ((parsed.pathname === "/" || parsed.pathname === "") && !parsed.search && !parsed.hash) {
    return false;
  }
  if (checkDns) {
    return await isHostResolvable(host);
  }
  return true;
}

export async function isYouTubePlayable(videoId) {
  if (!videoId) return false;
  if (ytCache.has(videoId)) return ytCache.get(videoId);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 7000);
  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`,
      { signal: ctrl.signal, headers: { "User-Agent": UA } }
    );
    const ok = res.ok;
    ytCache.set(videoId, ok);
    return ok;
  } catch {
    // Don't cache transient timeouts as permanent failure
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function isValidEmbedUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return false;
  const url = rawUrl.trim();
  if (!/^https?:\/\//i.test(url)) return false;
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  const host = parsed.hostname.toLowerCase();
  if (BLOCKED_EMBED_HOSTS.has(host)) return false;
  const yt = /(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{8,})/.exec(url);
  if (yt) {
    return await isYouTubePlayable(yt[1]);
  }
  return await isHostResolvable(host);
}

const NAMED_ENTITIES = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
};

export function decodeHtml(str) {
  if (!str || typeof str !== "string") return "";
  return str
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const cp = parseInt(hex, 16);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const cp = parseInt(dec, 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : _;
    })
    .replace(/&([a-z]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

export function stripTags(html) {
  if (!html) return "";
  return decodeHtml(
    String(html)
      .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|li|tr|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  )
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
}

export function cleanText(s) {
  return decodeHtml(String(s || ""))
    .replace(/\\?u00([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/⁄/g, "/")
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
}

export function normTitleKey(s) {
  let t = cleanText(s)
    // Strip trailing pipe metadata (e.g., "| EP-09 Added", "| Complete Season Pack", "|| Watch in Highest Quality")
    .replace(/\s*\|.*$/g, "")
    // Strip duplicated comma-separated SEO suffix if first half already has the title
    .replace(/,\s*([^,]{8,})$/, (m, tail) =>
      /(hindi|subbed|dubbed|movie|download|episodes?)/i.test(tail) ? "" : m
    )
    .toLowerCase()
    // Strip diacritics (fiancé -> fiance)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\{[^}]*\}/g, " ")
    // Normalize possessives (devils' / devil's -> devil)
    .replace(/['’]s\b/g, "")
    .replace(/s['’](?=\s|$)/g, "")
    .replace(
      /\b(hindi|tamil|telugu|malayalam|bengali|kannada|marathi|urdu|english|japanese|jap|eng|multi[\s-]?audio|dual[\s-]?audio|dubbed|dubs?|subbed|sub|donload|download|watch online free|watch online|watch in highest quality|full movie|full|movie|series|(?:1st|2nd|3rd|\d+th)\s*season|season\s*\d+|s\d+|part\s*\d+|ep[\s-]?\d+|episode\s*\d+|\d+-\d+|480p|720p|1080p|2160p|4k|hd|web[\s-]?dl|bluray|blu[\s-]?ray|hdtv|hevc|10bit|x264|x265|aac|ddp?\d(?:\.\d)?|esub|esubs|episodes?|complete|all episodes?|pack|added|updated|different|ova)\b/g,
      " "
    )
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\bin\s*$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return t;
}

export function seasonToken(...texts) {
  const s = texts.filter(Boolean).join(" ").toLowerCase();
  let m = s.match(/season\s*(\d+)/) || s.match(/\bseries\s*(\d+)\b/);
  if (m) return "s" + parseInt(m[1], 10);
  m = s.match(/\bpart\s*(\d+)\b/);
  if (m) return "p" + parseInt(m[1], 10);
  m = s.match(/\bs(\d{1,2})\b/);
  if (m) return "s" + parseInt(m[1], 10);
  return "";
}

const GENRE_RENAME = new Map([
  ["action & adventure", "Action & Adventure"],
  ["sci-fi & fantasy", "Sci-Fi & Fantasy"],
  ["sci fi & fantasy", "Sci-Fi & Fantasy"],
  ["science fiction", "Sci-Fi"],
  ["scifi", "Sci-Fi"],
  ["sci fi", "Sci-Fi"],
  ["war & politics", "War & Politics"],
  ["war politics", "War & Politics"],
  ["horror genre", "Horror"],
  ["crime", "Crime"],
  ["history", "Historical"],
  ["strategy game", "Strategy"],
  ["shonen", "Shounen"],
  ["advanture", "Adventure"],
  ["school life", "School"],
]);

const GENRE_DROP = new Set([
  "amazon prime video",
  "ani one india",
  "animetimes",
  "cartoon network",
  "crunchyroll",
  "disney channel",
  "hungama",
  "jio ott",
  "netflix",
  "nick",
  "pogo",
  "anime",
  "animes",
  "anime series",
  "anime movies",
  "anime movie",
  "tv movie",
  "japaneses",
  "hindi",
  "hindi dub",
  "hindi dubbed",
  "hindi dubbed anime",
  "multi audio",
  "dual audio",
  "ongoing",
  "completed",
  "uncategorized",
  "blog",
  "featured",
  "trending",
  "latest",
  "anal",
  "bondage",
  "domination",
  "female teacher",
  "femdom",
  "large breasts",
  "milf",
  "rape",
  "tits fuck",
  "uncensored",
  "erotica",
  "adult",
  "adult animation",
  "magical sex shift",
]);

export function cleanGenres(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    if (!raw || typeof raw !== "string") continue;
    const trimmed = cleanText(raw);
    const lower = trimmed.toLowerCase();
    if (!trimmed || trimmed.length > 26 || GENRE_DROP.has(lower)) continue;
    if (
      /\b(480p|720p|1080p|2160p|4k|hd|fhd|episode|season|download|dubbed|subbed|dub|sub|hindi|tamil|telugu|english|japanese|chinese|korean|donghua|cartoon|cartoons|anime|animes|web-dl|bluray|hevc)\b/i.test(
        lower
      )
    ) {
      continue;
    }
    if (/^[a-z0-9]+-[a-z0-9]+-[a-z0-9]+/.test(lower)) continue;
    const mapped = GENRE_RENAME.get(lower) || trimmed;
    if (!seen.has(mapped)) {
      seen.add(mapped);
      out.push(mapped);
    }
  }
  return out.slice(0, 10);
}

export async function extractVerifiedDownloads(html, baseUrl) {
  const candidates = [];
  const seen = new Set();
  const re = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  const hostHint =
    /(archive\.toonworld4all\.me|hubcloud|hubdrive|gdrive|drive\.google|mega\.nz|mediafire|dropbox|pixeldrain|gofile|pdisk|filepress|fastdl|krakenfiles|mixdrop|1fichier|filesfly|gateway-download|\/episode\/|\/download|\/dl\/|\/drive\/|razorshell|gdflix|filebee|hsalinks|gplinks|ouo\.io|mxdrop|telegram|t\.me|terabox|sfile|filevault|zfile|gdtot|gdlink)/i;
  const labelHint =
    /(download|480p|720p|1080p|2160p|4k|episode|ep\s*\d|season|batch|zip|gdrive|mega|hubcloud|pixeldrain|telegram)/i;

  for (const m of html.matchAll(re)) {
    let url = decodeHtml(m[1]).trim();
    if (!url || url.startsWith("#") || /^javascript:/i.test(url)) continue;
    try {
      url = new URL(url, baseUrl).href;
    } catch {
      continue;
    }
    const text = cleanText(stripTags(m[2])).slice(0, 80) || "Download";
    if (!hostHint.test(url) && !labelHint.test(text)) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    candidates.push({ text, url });
    if (candidates.length >= 150) break;
  }

  const verified = [];
  for (const c of candidates) {
    if (await isValidDownloadUrl(c.url, { checkDns: true })) {
      verified.push(c);
    }
  }
  return verified;
}

export async function extractVerifiedYouTubeEmbeds(html) {
  const ids = new Set();
  for (const m of html.matchAll(
    /(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/gi
  )) {
    ids.add(m[1]);
  }
  const episodes = [];
  let n = 1;
  for (const vid of ids) {
    if (await isYouTubePlayable(vid)) {
      episodes.push({
        number: n,
        label: `Episode ${n}`,
        key: String(n),
        servers: [
          {
            name: "YouTube",
            url: `https://www.youtube.com/embed/${vid}`,
            type: "embed",
          },
        ],
      });
      n++;
    }
  }
  return episodes;
}
