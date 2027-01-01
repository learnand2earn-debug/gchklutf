export interface AnimeOverviewRow {
  label: string;
  value?: string;
  links?: string[];
}

export interface DownloadLink {
  text?: string;
  url: string;
  internal?: boolean;
}

export interface DownloadPack {
  label?: string;
  dub?: string;
  season?: string;
  links?: DownloadLink[];
}

export interface AnimeCharacter {
  name: string;
  role?: string;
  char_img?: string;
  va?: string;
  lang?: string;
  va_img?: string;
}

export interface AnimeComment {
  id: number | string;
  parent?: number | string | null;
  author: string;
  date: string;
  text: string;
}

export interface AnimeSummary {
  id: number;
  slug: string;
  nt: string;
  en: string;
  poster: string;
  rating: string;
  status: string;
  statuses: string[];
  type: string;
  dur: string;
  views: string;
  viewsN: number;
  score: number;
  premiered: string;
  aired: string;
  genres: string[];
  studios: string[];
  watch: string;
  dlCount: number;
  date: string;
  dubs?: string[];
}

export interface AnimeItem extends AnimeSummary {
  eps?: number;
  native?: string;
  english?: string;
  synonyms?: string;
  producers?: string[];
  licensors?: string[];
  synopsis: string;
  overview?: AnimeOverviewRow[];
  downloads?: DownloadPack[];
  chars?: AnimeCharacter[];
  comments?: AnimeComment[];
  modified?: string;
  sources?: { siteId: number; name: string; url: string }[];
}

export interface ScheduleEntry {
  title: string;
  episode: string;
}

export interface CollectionsData {
  spotlight: number[];
  trending: number[];
  latest: number[];
  schedule: Record<string, ScheduleEntry[]>;
}

export interface StreamServer {
  name: string;
  url: string;
  type: string;
  dub?: string;
}

export interface StreamEpisode {
  number: number | string;
  label: string;
  key: string;
  season?: string;
  servers: StreamServer[];
}

export interface AnimeStream {
  title: string;
  episodes: StreamEpisode[];
}
