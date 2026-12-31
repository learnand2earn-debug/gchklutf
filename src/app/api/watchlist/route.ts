import { NextRequest, NextResponse } from "next/server";
import { SUMMARY_BY_ID } from "@/lib/catalog";

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("ids") || "";
  const ids = raw
    .split(",")
    .map((s) => parseInt(s.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0)
    .slice(0, 100);

  const items = [];
  const seen = new Set<number>();
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const a = SUMMARY_BY_ID[id];
    if (!a) continue;
    items.push({
      id: a.id,
      nt: a.nt,
      poster: a.poster,
      status: a.status,
      watch: a.watch,
      dlCount: a.dlCount || 0,
    });
  }

  return NextResponse.json({ items });
}
