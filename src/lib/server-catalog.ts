import { COLLECTIONS } from "@/lib/catalog";
import type { AnimeItem, AnimeStream } from "@/types/anime";

// See catalog.ts: avoid TypeScript literal-type inference on the large JSON.
const animesData = require("@/data/animes.json") as AnimeItem[];
const streamsData = require("@/data/streams.json") as Record<string, AnimeStream>;
const redirectsData = require("@/data/id-redirects.json") as Record<string, number>;

const ALL_ANIMES: AnimeItem[] = animesData as AnimeItem[];
const STREAMS_MAP: Record<string, AnimeStream> = streamsData as Record<
  string,
  AnimeStream
>;
const REDIRECTS_MAP: Record<string, number> = redirectsData as Record<
  string,
  number
>;

const ANIME_BY_ID: Record<number, AnimeItem> = Object.create(null);
for (const anime of ALL_ANIMES) {
  ANIME_BY_ID[anime.id] = anime;
}

export function getAllAnimes(): AnimeItem[] {
  return ALL_ANIMES;
}

export function getAnimeById(id: number): AnimeItem | undefined {
  return ANIME_BY_ID[id];
}

export function getRedirectTargetId(id: number): number | undefined {
  const target = REDIRECTS_MAP[String(id)];
  return target && ANIME_BY_ID[target] ? target : undefined;
}

export function getStreamById(id: number): AnimeStream | undefined {
  return STREAMS_MAP[String(id)];
}

export function getAllStreamIds(): number[] {
  return Object.keys(STREAMS_MAP)
    .map((k) => parseInt(k, 10))
    .filter((n) => Number.isFinite(n) && Boolean(ANIME_BY_ID[n]));
}

export function getSpotlightAnimes(): Pick<
  AnimeItem,
  | "id"
  | "nt"
  | "poster"
  | "watch"
  | "type"
  | "dur"
  | "score"
  | "status"
  | "synopsis"
  | "dlCount"
  | "aired"
  | "premiered"
>[] {
  return COLLECTIONS.spotlight
    .map((id) => ANIME_BY_ID[id])
    .filter((a): a is AnimeItem => Boolean(a))
    .map((a) => ({
      id: a.id,
      nt: a.nt,
      poster: a.poster,
      watch: a.watch,
      type: a.type,
      dur: a.dur,
      score: a.score,
      status: a.status,
      synopsis: (a.synopsis || "").replace(/\s+/g, " ").slice(0, 220),
      dlCount: a.dlCount,
      aired: a.aired,
      premiered: a.premiered,
    }));
}
