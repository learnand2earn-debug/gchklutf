// Hidden Backend Auto-Sync Agent — Website-Matched Poster Engine
// Downloads & localizes valid remote posters into public/assets/posters/ OR
// generates a custom 2:3 Obsidian & Crimson NiniAnimeNox Cinema Poster SVG
// whenever a title lacks a working poster image.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { UA, cleanText } from "./link-guard.mjs";

const POSTERS_DIR = path.join(process.cwd(), "public/assets/posters");
fs.mkdirSync(POSTERS_DIR, { recursive: true });

function detectImageExt(buf, contentType = "") {
  if (!buf || buf.length < 16) return null;
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // PNG
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return "png";
  // WebP (RIFF....WEBP)
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "webp";
  }
  // GIF
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) return "gif";
  // AVIF
  if (contentType.includes("avif")) return "avif";
  return null;
}

export async function downloadAndLocalizePoster(remoteUrl) {
  if (!remoteUrl || !/^https?:\/\//i.test(remoteUrl)) return null;
  const hash = crypto.createHash("sha1").update(remoteUrl).digest("hex").slice(0, 16);
  for (const ext of ["webp", "jpg", "png", "gif"]) {
    const existing = path.join(POSTERS_DIR, `${hash}.${ext}`);
    if (fs.existsSync(existing) && fs.statSync(existing).size > 2048) {
      return `/assets/posters/${hash}.${ext}`;
    }
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(remoteUrl, {
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent": UA,
        Accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
        Referer: new URL(remoteUrl).origin + "/",
      },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2048 || buf.length > 8 * 1024 * 1024) return null;
    const ext = detectImageExt(buf, ct);
    if (!ext) return null;
    const filename = `${hash}.${ext}`;
    fs.writeFileSync(path.join(POSTERS_DIR, filename), buf);
    return `/assets/posters/${filename}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function escapeXml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapLines(text, maxChars = 17, maxLines = 4) {
  const words = cleanText(text).split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars - 1) + "…" : w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : ["Hindi Dubbed Anime"];
}

// Pick subtle secondary aura color matching genre while staying faithful to
// NiniAnimeNox's Obsidian (#0d0f14) & Crimson (#ff4757) theme.
function pickAccentPalette(anime) {
  const g = (anime.genres || []).join(" ").toLowerCase();
  if (/fantasy|magic|isekai|supernatural/.test(g)) {
    return { primary: "#ff4757", secondary: "#a855f7", glow: "#ff4757" };
  }
  if (/sci-fi|mecha|cyberpunk|space/.test(g)) {
    return { primary: "#ff4757", secondary: "#06b6d4", glow: "#ff4757" };
  }
  if (/comedy|slice of life|kids|family/.test(g)) {
    return { primary: "#ff4757", secondary: "#f59e0b", glow: "#f59e0b" };
  }
  if (/romance|drama|shoujo/.test(g)) {
    return { primary: "#ff4757", secondary: "#ec4899", glow: "#ff4757" };
  }
  return { primary: "#ff4757", secondary: "#e11d48", glow: "#ff4757" };
}

export function generateThemeMatchedPoster(anime) {
  const id = anime.id || Date.now();
  const displayTitle = cleanText(anime.en || anime.nt || "Anime")
    .replace(/\s*\(Hindi Dubbed\)\s*/i, "")
    .replace(/\s*Hindi Dubbed.*$/i, "")
    .trim() || cleanText(anime.nt || "Anime");
  const lines = wrapLines(displayTitle, 16, 4);
  const { primary, secondary, glow } = pickAccentPalette(anime);

  const badgeStatus = escapeXml((anime.status || "Completed").toUpperCase());
  const badgeType = escapeXml((anime.type || "ANIME").toUpperCase().slice(0, 18));
  const year = escapeXml(
    (String(anime.premiered || anime.aired || "").match(/\d{4}/) || [])[0] || "HINDI DUB"
  );
  const genreLine = escapeXml((anime.genres || []).slice(0, 3).join(" · ") || "Hindi Dubbed");
  const initial = escapeXml((displayTitle[0] || "N").toUpperCase());

  const titleStartY = 345 - (lines.length - 1) * 18;
  const titleSvg = lines
    .map(
      (line, idx) =>
        `<text x="32" y="${titleStartY + idx * 38}" fill="#f4f6fb" font-family="Montserrat, Inter, system-ui, sans-serif" font-size="30" font-weight="800" letter-spacing="-0.5">${escapeXml(line)}</text>`
    )
    .join("\n    ");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="600" viewBox="0 0 400 600" role="img" aria-label="${escapeXml(displayTitle)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0d0f14"/>
      <stop offset="55%" stop-color="#141720"/>
      <stop offset="100%" stop-color="#1b202c"/>
    </linearGradient>
    <radialGradient id="aura1" cx="85%" cy="18%" r="65%">
      <stop offset="0%" stop-color="${glow}" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#0d0f14" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="aura2" cx="15%" cy="85%" r="55%">
      <stop offset="0%" stop-color="${secondary}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#0d0f14" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="accentBar" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${primary}"/>
      <stop offset="100%" stop-color="#f59e0b"/>
    </linearGradient>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#ffffff" stroke-opacity="0.035" stroke-width="1"/>
    </pattern>
  </defs>

  <rect width="400" height="600" fill="url(#bg)"/>
  <rect width="400" height="600" fill="url(#grid)"/>
  <rect width="400" height="600" fill="url(#aura1)"/>
  <rect width="400" height="600" fill="url(#aura2)"/>

  <!-- Cinema frame border -->
  <rect x="14" y="14" width="372" height="572" rx="18" fill="none" stroke="#ffffff" stroke-opacity="0.1" stroke-width="1.5"/>

  <!-- Top bar -->
  <rect x="32" y="34" width="44" height="5" rx="2.5" fill="url(#accentBar)"/>
  <rect x="268" y="28" width="100" height="24" rx="7" fill="#ff4757" fill-opacity="0.18" stroke="#ff4757" stroke-opacity="0.45"/>
  <text x="318" y="44" text-anchor="middle" fill="#ff7b86" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="0.8">${year}</text>

  <!-- Stylized Monogram Emblem -->
  <circle cx="200" cy="175" r="76" fill="#141720" fill-opacity="0.85" stroke="#ffffff" stroke-opacity="0.12" stroke-width="2"/>
  <circle cx="200" cy="175" r="64" fill="none" stroke="${primary}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="8 6"/>
  <text x="200" y="201" text-anchor="middle" fill="#f4f6fb" font-family="Montserrat, Inter, system-ui, sans-serif" font-size="76" font-weight="900">${initial}</text>

  <!-- Bottom cinema scrim -->
  <rect x="16" y="285" width="368" height="299" rx="16" fill="#0d0f14" fill-opacity="0.72"/>

  <!-- Title -->
  ${titleSvg}

  <!-- Genres -->
  <text x="32" y="492" fill="#a4aec2" font-family="Inter, system-ui, sans-serif" font-size="13" font-weight="500">${genreLine}</text>

  <!-- Pills -->
  <rect x="32" y="512" width="110" height="26" rx="7" fill="#1b202c" stroke="#ffffff" stroke-opacity="0.14"/>
  <text x="87" y="529" text-anchor="middle" fill="#34d399" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700">${badgeStatus}</text>

  <rect x="150" y="512" width="140" height="26" rx="7" fill="#1b202c" stroke="#ffffff" stroke-opacity="0.14"/>
  <text x="220" y="529" text-anchor="middle" fill="#f4f6fb" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="600">${badgeType}</text>

  <!-- Brand footer -->
  <line x1="32" y1="554" x2="368" y2="554" stroke="#ffffff" stroke-opacity="0.08"/>
  <text x="32" y="574" fill="#6e7891" font-family="Montserrat, Inter, system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1.6">NINIANIMENOX</text>
  <text x="368" y="574" text-anchor="end" fill="#f59e0b" font-family="Inter, system-ui, sans-serif" font-size="11" font-weight="700">HINDI DUB</text>
</svg>
`;

  const filename = `nox-${id}.svg`;
  fs.writeFileSync(path.join(POSTERS_DIR, filename), svg, "utf8");
  return `/assets/posters/${filename}`;
}

export async function ensureWebsitePoster(anime, remotePosterUrl = "") {
  const candidate = remotePosterUrl || anime.poster || "";
  if (candidate.startsWith("/assets/posters/")) {
    const abs = path.join(process.cwd(), "public", candidate.replace(/^\/+/, ""));
    if (fs.existsSync(abs)) return candidate;
  }
  if (/^https?:\/\//i.test(candidate)) {
    const localized = await downloadAndLocalizePoster(candidate);
    if (localized) return localized;
  }
  return generateThemeMatchedPoster(anime);
}
