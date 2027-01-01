import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";
import type {
  DownloadProgressEvent,
  MobileAnimeDetail,
  MobileStream,
  OfflineVaultItem,
} from "../types";

interface OfflineVaultPluginInterface {
  listDownloads(): Promise<{ items: OfflineVaultItem[]; totalBytes: number }>;
  startDownload(opts: {
    key: string;
    animeId: number;
    title: string;
    epLabel: string;
    poster: string;
    quality: string;
    dub: string;
    directUrl: string;
    embedUrl: string;
    fallbackUrl: string;
    useCaptured?: boolean;
  }): Promise<{ started: boolean; mode?: string; cancelled?: boolean }>;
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

// Web preview storage fallback so desktop preview can also test the Netflix Downloads UI cleanly
const WEB_VAULT_KEY = "ninianimenox_web_vault_v1";
const webListeners = new Set<(ev: DownloadProgressEvent) => void>();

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

export function resolveBestDownloadSource(opts: {
  detail?: MobileAnimeDetail | null;
  stream?: MobileStream | null;
  epIndex?: number;
  quality: string;
  dub: string;
}): { directUrl: string; embedUrl: string; fallbackUrl: string } {
  const { detail, stream, epIndex = 0, quality, dub } = opts;
  const qLower = quality.toLowerCase();
  const dubLower = dub.toLowerCase();

  // Collect candidate links from detail downloads matching dub/quality preference first
  const allLinks: { url: string; score: number }[] = [];
  for (const pack of detail?.downloads || []) {
    const packDub = (pack.dub || "").toLowerCase();
    const packLbl = (pack.label || "").toLowerCase();
    for (const lk of pack.links || []) {
      const url = (lk?.url || "").trim();
      if (!url || !/^https?:\/\//i.test(url)) continue;
      const txt = `${packLbl} ${(lk.text || "").toLowerCase()}`;
      let score = 0;
      if (dub !== "All" && packDub.includes(dubLower)) score += 10;
      if (txt.includes(qLower)) score += 6;
      if (/pixeldrain\.com\/u\//i.test(url)) score += 50;
      else if (/\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(url)) score += 60;
      else if (/hubcloud|gdrive|drive\.google|mega\.nz|mediafire/i.test(url)) score += 5;
      allLinks.push({ url, score });
    }
  }
  allLinks.sort((a, b) => b.score - a.score);

  const directHit = allLinks.find(
    (x) =>
      /pixeldrain\.com\/u\//i.test(x.url) ||
      /\.(mp4|mkv|webm|m3u8)(\?|$)/i.test(x.url)
  );

  // Check stream embed URL for this episode
  const ep = stream?.episodes?.[epIndex] || stream?.episodes?.[0];
  const embedSrv =
    ep?.servers?.find((s) => /vidly\.pro|vidfast\.pro|playdrive\.sbs/i.test(s.url)) ||
    ep?.servers?.[0];

  return {
    directUrl: directHit?.url || "",
    embedUrl: embedSrv?.url || "",
    fallbackUrl: allLinks[0]?.url || "",
  };
}

export async function startOfflineDownload(opts: {
  key: string;
  animeId: number;
  title: string;
  epLabel: string;
  poster: string;
  quality: string;
  dub: string;
  directUrl: string;
  embedUrl: string;
  fallbackUrl: string;
  useCaptured?: boolean;
}): Promise<{ started: boolean; mode?: string; cancelled?: boolean }> {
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
  return { started: true, mode: "web-preview" };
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
