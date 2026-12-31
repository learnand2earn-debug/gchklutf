import { NextRequest, NextResponse } from "next/server";
import { ANIME_SUMMARIES, normSearchText } from "@/lib/catalog";

export interface CompactAnimeCard {
  id: number;
  nt: string;
  poster: string;
  status: string;
  watch: string;
  dlCount: number;
}

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") || "").trim().toLowerCase();
  const limitParam = parseInt(req.nextUrl.searchParams.get("limit") || "8", 10);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 20)
    : 8;

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  const matches = ANIME_SUMMARIES.filter((a) => normSearchText(a).includes(q));

  // Prioritize titles that match at start and have playable streams or download links
  matches.sort((a, b) => {
    const aStarts = (a.nt || "").toLowerCase().startsWith(q) || (a.en || "").toLowerCase().startsWith(q) ? 1 : 0;
    const bStarts = (b.nt || "").toLowerCase().startsWith(q) || (b.en || "").toLowerCase().startsWith(q) ? 1 : 0;
    if (bStarts !== aStarts) return bStarts - aStarts;
    const aAvail = a.watch ? 2 : a.dlCount > 0 ? 1 : 0;
    const bAvail = b.watch ? 2 : b.dlCount > 0 ? 1 : 0;
    if (bAvail !== aAvail) return bAvail - aAvail;
    return (b.viewsN || 0) - (a.viewsN || 0);
  });

  const items: CompactAnimeCard[] = matches.slice(0, limit).map((a) => ({
    id: a.id,
    nt: a.nt,
    poster: a.poster,
    status: a.status,
    watch: a.watch,
    dlCount: a.dlCount || 0,
  }));

  return NextResponse.json({ items });
}
