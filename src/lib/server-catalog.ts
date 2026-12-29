import animesData from "@/data/animes.json";
import { COLLECTIONS } from "@/lib/catalog";
import type { AnimeItem } from "@/types/anime";

const ALL_ANIMES: AnimeItem[] = animesData as AnimeItem[];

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

export function getSpotlightAnimes(): Pick<
  AnimeItem,
  "id" | "nt" | "poster" | "watch" | "type" | "dur" | "score" | "status" | "synopsis" | "dlCount" | "aired" | "premiered"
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
      synopsis: a.synopsis,
      dlCount: a.dlCount,
      aired: a.aired,
      premiered: a.premiered,
    }));
}
