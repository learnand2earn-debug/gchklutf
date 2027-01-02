import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export interface AppVersionInfo {
  versionName: string;
  otaVersion: number;
  hasOtaBundle: boolean;
}

export interface UpdateCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  currentOtaVersion: number;
  latestVersion?: string;
  latestOtaVersion?: number;
  releaseNotes?: string;
  bundleUrl?: string;
  sizeKb?: number;
  error?: string;
}

export interface OtaProgressEvent {
  stage: "downloading" | "extracting" | "applying" | "done" | "error";
  percent: number;
  message: string;
}

interface LiveUpdaterPluginInterface {
  requestNotificationPermission(): Promise<void>;
  getVersionInfo(): Promise<AppVersionInfo>;
  checkForUpdate(opts?: { notify?: boolean }): Promise<UpdateCheckResult>;
  applyUpdate(opts: {
    bundleUrl: string;
    otaVersion: number;
    versionName: string;
  }): Promise<{ applied: boolean; otaVersion: number; versionName: string }>;
  addListener(
    eventName: "otaProgress",
    listenerFunc: (event: OtaProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

const LiveUpdaterPlugin = registerPlugin<LiveUpdaterPluginInterface>("LiveUpdater");

const isAndroid = () =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

const MANIFEST_URL =
  "https://raw.githubusercontent.com/learnand2earn-debug/gchklutf/main/mobile-app/ota/manifest.json";

export const APP_BUILTIN_VERSION = "1.1.0";
export const APP_BUILTIN_OTA_VERSION = 1;

export async function requestUpdateNotifications(): Promise<void> {
  if (isAndroid()) {
    try {
      await LiveUpdaterPlugin.requestNotificationPermission();
    } catch {}
  }
}

export async function getAppVersionInfo(): Promise<AppVersionInfo> {
  if (isAndroid()) {
    try {
      return await LiveUpdaterPlugin.getVersionInfo();
    } catch {}
  }
  return {
    versionName: APP_BUILTIN_VERSION,
    otaVersion: APP_BUILTIN_OTA_VERSION,
    hasOtaBundle: false,
  };
}

export async function checkForLiveUpdate(notify = true): Promise<UpdateCheckResult> {
  if (isAndroid()) {
    try {
      return await LiveUpdaterPlugin.checkForUpdate({ notify });
    } catch {
      return {
        updateAvailable: false,
        currentVersion: APP_BUILTIN_VERSION,
        currentOtaVersion: APP_BUILTIN_OTA_VERSION,
        error: "Could not reach update server",
      };
    }
  }

  // Web preview fallback check against GitHub manifest
  try {
    const res = await fetch(`${MANIFEST_URL}?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const m = await res.json();
    const latestOta = Number(m.otaVersion || APP_BUILTIN_OTA_VERSION);
    return {
      updateAvailable: latestOta > APP_BUILTIN_OTA_VERSION && Boolean(m.bundleUrl),
      currentVersion: APP_BUILTIN_VERSION,
      currentOtaVersion: APP_BUILTIN_OTA_VERSION,
      latestVersion: m.versionName || APP_BUILTIN_VERSION,
      latestOtaVersion: latestOta,
      releaseNotes: m.releaseNotes || "",
      bundleUrl: m.bundleUrl || "",
      sizeKb: m.sizeKb || 0,
    };
  } catch {
    return {
      updateAvailable: false,
      currentVersion: APP_BUILTIN_VERSION,
      currentOtaVersion: APP_BUILTIN_OTA_VERSION,
    };
  }
}

export async function applyLiveUpdate(opts: {
  bundleUrl: string;
  otaVersion: number;
  versionName: string;
}): Promise<boolean> {
  if (isAndroid()) {
    const res = await LiveUpdaterPlugin.applyUpdate(opts);
    return Boolean(res?.applied);
  }
  window.location.reload();
  return true;
}

export function subscribeOtaProgress(
  cb: (ev: OtaProgressEvent) => void
): () => void {
  if (!isAndroid()) return () => {};
  let handle: PluginListenerHandle | null = null;
  LiveUpdaterPlugin.addListener("otaProgress", cb)
    .then((h) => {
      handle = h;
    })
    .catch(() => {});
  return () => {
    if (handle) handle.remove().catch(() => {});
  };
}
