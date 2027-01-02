import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import type {
  DownloadProgressEvent,
  MobileAnimeDetail,
  MobileStream,
  OfflineVaultItem,
} from "../types";

export type AudioLangId =
  | "Hindi"
  | "Urdu"
  | "English"
  | "Japanese"
  | "Tamil"
  | "Telugu"
  | "Multi-Audio";

export const AUDIO_LANGUAGES: { id: AudioLangId; label: string; native: string }[] = [
  { id: "Hindi", label: "Hindi", native: "हिन्दी" },
  { id: "Urdu", label: "Urdu", native: "اردو" },
  { id: "English", label: "English", native: "ENG" },
  { id: "Japanese", label: "Japanese", native: "日本語" },
  { id: "Tamil", label: "Tamil", native: "தமிழ்" },
  { id: "Telugu", label: "Telugu", native: "తెలుగు" },
  { id: "Multi-Audio", label: "Multi", native: "ALL" },
];

interface OfflineVaultPluginInterface {
  setFullscreen(opts: { enabled: boolean }): Promise<void>;
  listDownloads(): Promise<{ items: OfflineVaultItem[]; totalBytes: number }>;
  startDownload(opts: {
    key: string;
    animeId: number;
    title: string;
    epLabel: string;
    poster: string;
    quality: string;
    dub: string;
    directUrls: string[];
    embedUrls: string[];
    fallbackUrls: string[];
    useCaptured?: boolean;
  }): Promise<{ started: boolean; cancelled?: boolean }>;
  cancelDownload(opts: { key: string }): Promise<void>;
  deleteDownload(opts: { key: string }): Promise<void>;
  clearAllDownloads(): Promise<void>;
  playOffline(opts: { key: string }): Promise<void>;
  addListener(
    eventName: "downloadProgress",
    listenerFunc: (event: DownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const OfflineVaultPlugin = registerPlugin<OfflineVaultPluginInterface>("OfflineVault");

const isAndroid = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

const LANG_KEY = "ninianimenox_audio_lang_v1";
const WEB_VAULT_KEY = "ninianimenox_web_vault_v1";
const webListeners = new Set<(ev: DownloadProgressEvent) => void>();

export async function setNativeFullscreen(enabled: boolean): Promise<void> {
  if (isAndroid()) {
    try {
      await OfflineVaultPlugin.setFullscreen({ enabled });
      return;
    } catch {}
  }
  try {
    if (enabled && document.documentElement.requestFullscreen) {
      await document.documentElement.requestFullscreen();
    } else if (!enabled && document.fullscreenElement && document.exitFullscreen) {
      await document.exitFullscreen();
    }
  } catch {}
}

export async function loadPreferredLanguage(): Promise<AudioLangId> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key: LANG_KEY });
      if (value && AUDIO_LANGUAGES.some((l) => l.id === value)) {
        return value as AudioLangId;
      }
    }
  } catch {}
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw && AUDIO_LANGUAGES.some((l) => l.id === raw)) {
      return raw as AudioLangId;
    }
  } catch {}
  return "Hindi";
}

export async function savePreferredLanguage(lang: AudioLangId): Promise<void> {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {}
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key: LANG_KEY, value: lang });
    }
  } catch {}
}

function readWebVault(): OfflineVaultItem[] {
  try {
    const raw = localStorage.getItem(WEB_VAULT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeWebVault(items: OfflineVaultItem[]) {
  try {
    localStorage.setItem(WEB_VAULT_KEY, JSON.stringify(items));
  } catch {}
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 MB";
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  return `${Math.max(0.1, bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function listOfflineDownloads(): Promise<{
  items: OfflineVaultItem[];
  totalBytes: number;
}> {
  if (isAndroid()) {
    try {
      const res = await OfflineVaultPlugin.listDownloads();
      return {
        items: Array.isArray(res?.items) ? res.items : [],
        totalBytes: res?.totalBytes || 0,
      };
    } catch {
      return { items: [], totalBytes: 0 };
    }
  }
  const items = readWebVault();
  const totalBytes = items.reduce((sum, x) => sum + (x.sizeBytes || 0), 0);
  return { items, totalBytes };
}

export function subscribeDownloadProgress(
  cb: (ev: DownloadProgressEvent) => void
): () => void {
  if (isAndroid()) {
    let handle: PluginListenerHandle | null = null;
    OfflineVaultPlugin.addListener("downloadProgress", cb)
      .then((h) => {
        handle = h;
      })
      .catch(() => {});
    return () => {
      if (handle) handle.remove().catch(() => {});
    };
  }
  webListeners.add(cb);
  return () => {
    webListeners.delete(cb);
  };
}

export function resolveDownloadCandidates(opts: {
  detail?: MobileAnimeDetail | null;
  stream?: MobileStream | null;
  epIndex?: number;
  quality: string;
  lang: string;
}): { directUrls: string[]; embedUrls: string[]; fallbackUrls: string[] } {
  const { detail, stream, epIndex = 0, quality, lang } = opts;
  const qLower = quality.toLowerCase();
  const langLower = lang.toLowerCase();

  const scored: { url: string; score: number; isDirect: boolean }[] = [];
  const seen = new Set<string>();

  for (const pack of detail?.downloads || []) {
    const packDub = (pack.dub || "").toLowerCase();
    const packLbl = (pack.label || "").toLowerCase();
    for (const lk of pack.links || []) {
      const url = (lk?.url || "").trim();
      if (!url || !/^https?:\/\//i.test(url) || seen.has(url)) continue;
      seen.add(url);
      const txt = `${packLbl} ${(lk.text || "").toLowerCase()}`;
      let score = 0;
      if (lang !== "Multi-Audio" && (packDub.includes(langLower) || txt.includes(langLower))) {
        score += 12;
      }
      if (txt.includes(qLower)) score += 8;
      const isDirect =
        /\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(url) || /pixeldrain\.com\/u\//i.test(url);
      if (/\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(url)) score += 60;
      else if (/pixeldrain\.com\/u\//i.test(url)) score += 45;
      else if (/hubcloud|gdrive|drive\.google|mega\.nz|mediafire/i.test(url)) score += 15;
      scored.push({ url, score, isDirect });
    }
  }
  scored.sort((a, b) => b.score - a.score);

  const directUrls = scored
    .filter((x) => x.isDirect)
    .slice(0, 8)
    .map((x) => x.url);

  const fallbackUrls = scored
    .filter((x) => !x.isDirect)
    .slice(0, 8)
    .map((x) => x.url);

  // Build ordered embed URLs (Vidly HD -> VidFast HD -> NoxPlay -> PlayAPI)
  const ep = stream?.episodes?.[epIndex] || stream?.episodes?.[0];
  const embedUrls: string[] = [];
  for (const srv of ep?.servers || []) {
    if (srv?.url && !srv.url.includes("youtube.com") && !embedUrls.includes(srv.url)) {
      embedUrls.push(srv.url);
    }
  }

  return { directUrls, embedUrls, fallbackUrls };
}

export async function startOfflineDownload(opts: {
  key: string;
  animeId: number;
  title: string;
  epLabel: string;
  poster: string;
  quality: string;
  dub: string;
  directUrls: string[];
  embedUrls: string[];
  fallbackUrls: string[];
  useCaptured?: boolean;
}): Promise<{ started: boolean; cancelled?: boolean }> {
  if (isAndroid()) {
    return await OfflineVaultPlugin.startDownload(opts);
  }

  // Web preview simulation for testing UI states cleanly in desktop Chrome
  const emit = (ev: DownloadProgressEvent) => {
    for (const l of webListeners) l(ev);
  };
  emit({ key: opts.key, status: "downloading", percent: 25, downloadedMb: 18, totalMb: 72 });
  setTimeout(() => {
    emit({ key: opts.key, status: "downloading", percent: 70, downloadedMb: 50, totalMb: 72 });
  }, 350);
  setTimeout(() => {
    const items = readWebVault().filter((x) => x.key !== opts.key);
    items.unshift({
      key: opts.key,
      animeId: opts.animeId,
      title: opts.title,
      epLabel: opts.epLabel,
      poster: opts.poster,
      quality: opts.quality,
      dub: opts.dub,
      fileName: `${opts.key}.noxvid`,
      sizeBytes: 75497472,
      downloadedAt: Date.now(),
    });
    writeWebVault(items);
    emit({ key: opts.key, status: "done", percent: 100, downloadedMb: 72, totalMb: 72 });
  }, 700);
  return { started: true };
}

export async function cancelOfflineDownload(key: string): Promise<void> {
  if (isAndroid()) {
    await OfflineVaultPlugin.cancelDownload({ key });
  }
}

export async function deleteOfflineDownload(key: string): Promise<void> {
  if (isAndroid()) {
    await OfflineVaultPlugin.deleteDownload({ key });
    return;
  }
  const next = readWebVault().filter((x) => x.key !== key);
  writeWebVault(next);
}

export async function clearAllOfflineDownloads(): Promise<void> {
  if (isAndroid()) {
    await OfflineVaultPlugin.clearAllDownloads();
    return;
  }
  writeWebVault([]);
}

export async function playOfflineDownload(key: string): Promise<boolean> {
  if (isAndroid()) {
    await OfflineVaultPlugin.playOffline({ key });
    return true;
  }
  return false;
}
