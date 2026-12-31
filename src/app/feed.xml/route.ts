import { NextResponse } from "next/server";
import { ANIME_SUMMARIES, getLatestSummaries } from "@/lib/catalog";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, absUrl } from "@/lib/seo";

export const dynamic = "force-static";

function escXml(s: string): string {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function GET() {
  const latest = getLatestSummaries();
  const seen = new Set(latest.map((a) => a.id));
  const extra = ANIME_SUMMARIES.filter((a) => !seen.has(a.id))
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
    .slice(0, Math.max(0, 50 - latest.length));

  const items = [...latest, ...extra].slice(0, 50);

  const xmlItems = items
    .map((a) => {
      const link = absUrl(`/anime/${a.id}`);
      const pubDate = a.date && !Number.isNaN(Date.parse(a.date))
        ? new Date(a.date).toUTCString()
        : new Date().toUTCString();
      const desc = `${a.nt} — ${a.type} (${a.status}).${a.watch ? " Built-in Live Watch stream available." : ""}${a.dlCount ? ` ${a.dlCount} verified HD download links.` : ""}${a.genres?.length ? ` Genres: ${a.genres.slice(0, 5).join(", ")}.` : ""}`;
      return `    <item>
      <title>${escXml(a.nt)}</title>
      <link>${escXml(link)}</link>
      <guid isPermaLink="true">${escXml(link)}</guid>
      <pubDate>${escXml(pubDate)}</pubDate>
      <category>${escXml(a.type)}</category>
      <description>${escXml(desc)}</description>
      <enclosure url="${escXml(absUrl(a.poster))}" type="image/webp" length="0" />
    </item>`;
    })
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escXml(SITE_NAME)} — Latest Hindi Dubbed Anime, Movies &amp; Cartoons</title>
    <link>${escXml(SITE_URL)}</link>
    <description>${escXml(SITE_TAGLINE)}</description>
    <language>en-us</language>
    <atom:link href="${escXml(`${SITE_URL}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${xmlItems}
  </channel>
</rss>
`;

  return new NextResponse(rss, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
