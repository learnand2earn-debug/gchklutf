import type { AnimeSummary, CollectionsData } from "@/types/anime";

// Catalog JSON is loaded with require() rather than static ES imports: the
// dataset contains tens of thousands of records, and static JSON imports make
// TypeScript infer literal types for every field (which exceeds the compiler
// heap). Webpack still resolves and bundles/reads these files normally.
const summariesData = require("@/data/summaries.json") as AnimeSummary[];
const collectionsData = require("@/data/collections.json") as CollectionsData;

export const ANIME_SUMMARIES: AnimeSummary[] = summariesData as AnimeSummary[];
export const COLLECTIONS: CollectionsData = collectionsData as CollectionsData;

export const SUMMARY_BY_ID: Record<number, AnimeSummary> = Object.create(null);
for (const item of ANIME_SUMMARIES) {
  SUMMARY_BY_ID[item.id] = item;
}

export const TOTAL_ANIME_COUNT = ANIME_SUMMARIES.length;
export const LIVE_WATCH_COUNT = ANIME_SUMMARIES.filter((a) => Boolean(a.watch)).length;
export const ANIME_CATEGORY_COUNT = ANIME_SUMMARIES.filter(
  (a) => a.type === "Hindi Dubbed Anime"
).length;
export const MOVIES_CATEGORY_COUNT = ANIME_SUMMARIES.filter(
  (a) => a.type === "MOVIE" || a.status === "Movie"
).length;
export const CARTOON_CATEGORY_COUNT = ANIME_SUMMARIES.filter(
  (a) => a.type === "Cartoon"
).length;

export const ALL_GENRES: string[] = Array.from(
  new Set(ANIME_SUMMARIES.flatMap((a) => a.genres || []))
).sort((a, b) => a.localeCompare(b));

export const PUBLIC_GENRES: string[] = (() => {
  const counts = new Map<string, number>();
  for (const a of ANIME_SUMMARIES) {
    for (const g of a.genres || []) {
      if (/^(Hentai|Adult)$/i.test(g)) continue;
      counts.set(g, (counts.get(g) || 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .filter(([, c]) => c >= 10)
    .map(([g]) => g)
    .sort((a, b) => a.localeCompare(b));
})();

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export function isAdultAnime(a: AnimeSummary): boolean {
  return (
    (a.genres || []).some((g) => /^(Hentai|Adult)$/i.test(g)) ||
    /hentai/i.test(a.status || "") ||
    (a.statuses || []).some((s) => /hentai/i.test(s)) ||
    /18\+|rx/i.test(`${a.rating || ""} ${a.nt || ""}`)
  );
}

export function getSummaryById(id: number): AnimeSummary | undefined {
  return SUMMARY_BY_ID[id];
}

export function normSearchText(a: AnimeSummary): string {
  return `${a.nt} ${a.en} ${a.slug.replace(/-/g, " ")} ${(a.genres || []).join(" ")}`.toLowerCase();
}

export function letterOf(a: AnimeSummary): string {
  const t = (a.en || a.nt || "").trim().toUpperCase();
  if (!t) return "other";
  const c = t.charAt(0);
  if (c >= "A" && c <= "Z") return c;
  if (c >= "0" && c <= "9") return "0-9";
  return "other";
}

export function getSafeLiveShowcase(limit = 6): AnimeSummary[] {
  return ANIME_SUMMARIES.filter((a) => Boolean(a.watch) && !isAdultAnime(a))
    .sort((x, y) => (y.viewsN || 0) - (x.viewsN || 0))
    .slice(0, limit);
}

export function getTrendingSummaries(): AnimeSummary[] {
  return COLLECTIONS.trending
    .map((id) => SUMMARY_BY_ID[id])
    .filter((item): item is AnimeSummary => Boolean(item));
}

export function getLatestSummaries(): AnimeSummary[] {
  const fromCollection = COLLECTIONS.latest
    .map((id) => SUMMARY_BY_ID[id])
    .filter((item): item is AnimeSummary => Boolean(item));
  if (fromCollection.length > 0) return fromCollection;
  return ANIME_SUMMARIES.slice()
    .sort((x, y) => (y.date || "").localeCompare(x.date || ""))
    .slice(0, 12);
}

export function getRecommendedSummaries(
  target: Pick<AnimeSummary, "id" | "genres">,
  limit = 6
): AnimeSummary[] {
  const genreSet = new Set(target.genres || []);
  return ANIME_SUMMARIES.filter((x) => x.id !== target.id)
    .map((x) => {
      const overlap = (x.genres || []).reduce(
        (acc, g) => acc + (genreSet.has(g) ? 1 : 0),
        0
      );
      return { item: x, overlap };
    })
    .sort((a, b) => b.overlap - a.overlap || (b.item.viewsN || 0) - (a.item.viewsN || 0))
    .slice(0, limit)
    .map((entry) => entry.item);
}

export interface FilterFacets {
  genres: [string, number][];
  studios: [string, number][];
  statuses: [string, number][];
  types: [string, number][];
  years: [string, number][];
}

let cachedFacets: FilterFacets | null = null;

export function getFilterFacets(): FilterFacets {
  if (cachedFacets) return cachedFacets;
  const genreMap = new Map<string, number>();
  const studioMap = new Map<string, number>();
  const statusMap = new Map<string, number>();
  const typeMap = new Map<string, number>();
  const yearMap = new Map<string, number>();

  const EXTRA_STATUSES = new Set(["Fan Dubbed", "Doraemon Movies Hindi Dubbed"]);

  for (const a of ANIME_SUMMARIES) {
    for (const g of a.genres || []) {
      genreMap.set(g, (genreMap.get(g) || 0) + 1);
    }
    for (const s of a.studios || []) {
      studioMap.set(s, (studioMap.get(s) || 0) + 1);
    }
    const seenStatus = new Set<string>();
    if (a.status) {
      seenStatus.add(a.status);
      statusMap.set(a.status, (statusMap.get(a.status) || 0) + 1);
    }
    for (const st of a.statuses || []) {
      if (EXTRA_STATUSES.has(st) && !seenStatus.has(st)) {
        seenStatus.add(st);
        statusMap.set(st, (statusMap.get(st) || 0) + 1);
      }
    }
    if (a.type) {
      typeMap.set(a.type, (typeMap.get(a.type) || 0) + 1);
    }
    const m = /(\d{4})/.exec(a.premiered || a.date || "");
    if (m) {
      yearMap.set(m[1], (yearMap.get(m[1]) || 0) + 1);
    }
  }

  cachedFacets = {
    genres: Array.from(genreMap.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    studios: Array.from(studioMap.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    statuses: Array.from(statusMap.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    types: Array.from(typeMap.entries()).sort((a, b) => a[0].localeCompare(b[0])),
    years: Array.from(yearMap.entries()).sort((a, b) => b[0].localeCompare(a[0])),
  };
  return cachedFacets;
}
