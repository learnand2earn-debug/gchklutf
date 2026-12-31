#!/usr/bin/env node
// Off-Page Auto-Indexing Ping Helper (IndexNow for Bing / Yandex / Seznam / Naver)
// Usage:
//   NEXT_PUBLIC_SITE_URL=https://yourdomain.com INDEXNOW_KEY=yourkey node backend-agent/seo-ping.mjs /anime/2551 /watch/2551

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ninianimenox.com").replace(/\/+$/, "");
const INDEXNOW_KEY = process.env.INDEXNOW_KEY || "";

export async function pingIndexNow(relativePaths = []) {
  if (!INDEXNOW_KEY) {
    return { skipped: true, reason: "INDEXNOW_KEY env not set" };
  }
  const urlList = relativePaths
    .filter(Boolean)
    .slice(0, 1000)
    .map((p) => (/^https?:\/\//i.test(p) ? p : `${SITE_URL}${p.startsWith("/") ? p : `/${p}`}`));

  if (urlList.length === 0) return { skipped: true, reason: "No URLs to submit" };

  const host = new URL(SITE_URL).hostname;
  const payload = {
    host,
    key: INDEXNOW_KEY,
    keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
    urlList,
  };

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return { ok: res.ok, status: res.status, submitted: urlList.length };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("seo-ping.mjs")) {
  const paths = process.argv.slice(2);
  pingIndexNow(paths.length ? paths : ["/", "/search?watch=1", "/sitemap.xml"]).then((r) =>
    console.log("IndexNow result:", r)
  );
}
