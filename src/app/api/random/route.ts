import { NextResponse } from "next/server";
import { ANIME_SUMMARIES, isAdultAnime } from "@/lib/catalog";

const PLAYABLE_POOL = ANIME_SUMMARIES.filter(
  (a) => !isAdultAnime(a) && (Boolean(a.watch) || (a.dlCount || 0) > 0)
);

export const dynamic = "force-dynamic";

export async function GET() {
  const pool = PLAYABLE_POOL.length > 0 ? PLAYABLE_POOL : ANIME_SUMMARIES;
  if (!pool.length) {
    return NextResponse.json({ id: null }, { status: 404 });
  }
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return NextResponse.json(
    { id: pick.id },
    { headers: { "Cache-Control": "no-store" } }
  );
}
