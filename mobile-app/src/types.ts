export interface MobileSummary {
  id: number;
  nt: string;
  en: string;
  poster: string;
  status: string;
  type: string;
  score: number;
  viewsN: number;
  views: string;
  premiered: string;
  genres: string[];
  watch: string;
  dlCount: number;
  date: string;
  dubs?: string[];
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

export interface AnimeOverviewRow {
  label: string;
  value?: string;
  links?: string[];
}

export interface MobileAnimeDetail {
  id: number;
  nt: string;
  en: string;
  english: string;
  native: string;
  poster: string;
  rating: string;
  status: string;
  type: string;
  dur: string;
  views: string;
  score: number;
  premiered: string;
  aired: string;
  eps?: number;
  genres: string[];
  studios: string[];
  dubs: string[];
  watch: string;
  dlCount: number;
  date: string;
  synopsis: string;
  overview: AnimeOverviewRow[];
  downloads: DownloadPack[];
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

export interface MobileStream {
  title: string;
  episodes: StreamEpisode[];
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

export interface CatalogMeta {
  builtAt: string;
  totalTitles: number;
  animeCount: number;
  movieCount: number;
  cartoonCount: number;
  watchCount: number;
  totalDownloads: number;
  totalStreamEpisodes: number;
  detailShards: number;
  streamShards: number;
  genres: { name: string; count: number }[];
}

export interface AuthUser {
  email: string;
  name: string;
  photoUrl?: string;
  provider: "google-oauth" | "android-gmail" | "gmail-verified";
  signedInAt: string;
}

export interface WatchHistoryItem {
  id: number;
  title: string;
  poster: string;
  epIndex: number;
  epLabel: string;
  updatedAt: number;
}

export interface OfflineVaultItem {
  key: string;
  animeId: number;
  title: string;
  epLabel: string;
  poster: string;
  quality: string;
  dub: string;
  fileName: string;
  sizeBytes: number;
  downloadedAt: number;
  isTs?: boolean;
}

export interface DownloadProgressEvent {
  key: string;
  status: "preparing" | "downloading" | "done" | "cancelled" | "error" | "needs-mirror";
  percent: number;
  downloadedMb: number;
  totalMb: number;
  error?: string;
}

export type TabKey = "home" | "live" | "downloads" | "search" | "profile";

export type ScreenRoute =
  | { kind: "tab"; tab: TabKey }
  | { kind: "detail"; id: number }
  | { kind: "watch"; id: number; epIndex?: number };
