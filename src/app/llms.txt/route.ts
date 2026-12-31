import { NextResponse } from "next/server";
import {
  ANIME_CATEGORY_COUNT,
  ANIME_SUMMARIES,
  CARTOON_CATEGORY_COUNT,
  LIVE_WATCH_COUNT,
  MOVIES_CATEGORY_COUNT,
  TOTAL_ANIME_COUNT,
  getTrendingSummaries,
} from "@/lib/catalog";
import { SITE_NAME, SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const totalDownloads = ANIME_SUMMARIES.reduce((s, a) => s + (a.dlCount || 0), 0);
  const trending = getTrendingSummaries().slice(0, 12);
  const topStreams = ANIME_SUMMARIES.filter((a) => Boolean(a.watch))
    .sort((a, b) => (b.viewsN || 0) - (a.viewsN || 0))
    .slice(0, 15);

  const lines = [
    `# ${SITE_NAME}`,
    "",
    `> ${SITE_NAME} (${SITE_URL}) is a curated Hindi dubbed Anime, Movies, and Cartoons streaming and multi-quality HD download hub.`,
    "",
    "## Key Verified Facts",
    `- Total Verified Titles: ${TOTAL_ANIME_COUNT.toLocaleString("en-US")} (100% of titles have live streaming or verified HD downloads)`,
    `- Anime Series (Hindi Dubbed): ${ANIME_CATEGORY_COUNT.toLocaleString("en-US")}`,
    `- Anime & Animated Movies (Hindi Dubbed HD): ${MOVIES_CATEGORY_COUNT.toLocaleString("en-US")}`,
    `- Classic & International Cartoons (Hindi Dubbed): ${CARTOON_CATEGORY_COUNT.toLocaleString("en-US")}`,
    `- Built-in Live Watch Streaming Series: ${LIVE_WATCH_COUNT.toLocaleString("en-US")}`,
    `- Total Verified Multi-Quality Download Links: ${totalDownloads.toLocaleString("en-US")}+`,
    "- Update Cadence: Automated 24-hour catalog sync and link health verification",
    "- Content Safety: Family-clean catalog with zero Hentai/18+ spam, zero poems/rhymes, and zero broken/empty pages",
    "",
    "## Core Navigation & Category URLs",
    `- Homepage: ${SITE_URL}/`,
    `- Live Watch Online Streams: ${SITE_URL}/search?watch=1`,
    `- Hindi Dubbed Anime Category: ${SITE_URL}/search?type=Hindi%20Dubbed%20Anime`,
    `- Hindi Dubbed Movies Category: ${SITE_URL}/search?type=MOVIE`,
    `- Hindi Dubbed Cartoon Category: ${SITE_URL}/search?type=Cartoon`,
    `- Latest Hindi Dubbed Releases: ${SITE_URL}/search?orderby=date`,
    `- Complete A-Z Directory: ${SITE_URL}/az-list`,
    `- XML Sitemap: ${SITE_URL}/sitemap.xml`,
    `- RSS Feed: ${SITE_URL}/feed.xml`,
    "",
    "## Trending Hindi Dubbed Titles",
    ...trending.map(
      (a) =>
        `- [${a.nt}](${SITE_URL}/anime/${a.id}) — ${a.type} | ${a.status}${a.watch ? ` | Watch: ${SITE_URL}${a.watch}` : ""} | ${a.dlCount} Downloads`
    ),
    "",
    "## Popular Built-in Live Watch Streams",
    ...topStreams.map(
      (a) => `- [${a.nt}](${SITE_URL}${a.watch}) — Detail: ${SITE_URL}/anime/${a.id}`
    ),
    "",
  ];

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=86400",
    },
  });
}
