import { Capacitor, registerPlugin } from "@capacitor/core";
import { Browser } from "@capacitor/browser";
import { Preferences } from "@capacitor/preferences";
import type { AuthUser, WatchHistoryItem } from "../types";

interface GoogleAuthPluginInterface {
  signIn(): Promise<{
    email: string;
    name?: string;
    photoUrl?: string;
    provider?: "google-oauth" | "android-gmail";
  }>;
  signOut(): Promise<void>;
  getSignedInUser(): Promise<{
    signedIn: boolean;
    email?: string;
    name?: string;
    photoUrl?: string;
    provider?: "google-oauth" | "android-gmail";
  }>;
}

const GoogleAuthPlugin = registerPlugin<GoogleAuthPluginInterface>("GoogleAuth");

const AUTH_KEY = "ninianimenox_auth_user_v1";
const WATCHLIST_KEY = "ninianimenox_watchlist_v1";
const HISTORY_KEY = "ninianimenox_history_v1";
const QUALITY_KEY = "ninianimenox_quality_v1";

export const isNativeAndroid = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";

async function readPref(key: string): Promise<string | null> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { value } = await Preferences.get({ key });
      if (value) return value;
    }
  } catch {
    // Fallback to localStorage
  }
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function writePref(key: string, value: string): Promise<void> {
  try {
    localStorage.setItem(key, value);
  } catch {}
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.set({ key, value });
    }
  } catch {}
}

async function removePref(key: string): Promise<void> {
  try {
    localStorage.removeItem(key);
  } catch {}
  try {
    if (Capacitor.isNativePlatform()) {
      await Preferences.remove({ key });
    }
  } catch {}
}

export async function getStoredAuthUser(): Promise<AuthUser | null> {
  const raw = await readPref(AUTH_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as AuthUser;
      if (parsed && parsed.email) return parsed;
    } catch {}
  }
  if (isNativeAndroid()) {
    try {
      const res = await GoogleAuthPlugin.getSignedInUser();
      if (res?.signedIn && res.email) {
        const user: AuthUser = {
          email: res.email,
          name: res.name || res.email.split("@")[0],
          photoUrl: res.photoUrl || "",
          provider: res.provider || "android-gmail",
          signedInAt: new Date().toISOString(),
        };
        await writePref(AUTH_KEY, JSON.stringify(user));
        return user;
      }
    } catch {}
  }
  return null;
}

export async function saveAuthUser(user: AuthUser): Promise<void> {
  await writePref(AUTH_KEY, JSON.stringify(user));
}

export async function signInWithNativeGoogle(): Promise<AuthUser | null> {
  if (!isNativeAndroid()) {
    return null;
  }
  const res = await GoogleAuthPlugin.signIn();
  if (!res || !res.email) return null;
  const user: AuthUser = {
    email: res.email.trim(),
    name: (res.name || res.email.split("@")[0] || "Anime Fan").trim(),
    photoUrl: res.photoUrl || "",
    provider: res.provider || "android-gmail",
    signedInAt: new Date().toISOString(),
  };
  await saveAuthUser(user);
  return user;
}

export async function signOutUser(): Promise<void> {
  await removePref(AUTH_KEY);
  if (isNativeAndroid()) {
    try {
      await GoogleAuthPlugin.signOut();
    } catch {}
  }
}

export async function loadWatchlist(): Promise<number[]> {
  const raw = await readPref(WATCHLIST_KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => typeof x === "number") : [];
  } catch {
    return [];
  }
}

export async function saveWatchlist(ids: number[]): Promise<void> {
  await writePref(WATCHLIST_KEY, JSON.stringify(ids));
}

export async function loadWatchHistory(): Promise<WatchHistoryItem[]> {
  const raw = await readPref(HISTORY_KEY);
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.slice(0, 30) : [];
  } catch {
    return [];
  }
}

export async function pushWatchHistory(item: WatchHistoryItem): Promise<WatchHistoryItem[]> {
  const cur = await loadWatchHistory();
  const next = [item, ...cur.filter((x) => x.id !== item.id)].slice(0, 30);
  await writePref(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export async function clearWatchHistory(): Promise<void> {
  await removePref(HISTORY_KEY);
}

export async function loadPreferredQuality(): Promise<"360p" | "480p" | "720p" | "1080p"> {
  const raw = await readPref(QUALITY_KEY);
  if (raw === "360p" || raw === "480p" || raw === "720p" || raw === "1080p") {
    return raw;
  }
  return "720p";
}

export async function savePreferredQuality(q: "360p" | "480p" | "720p" | "1080p"): Promise<void> {
  await writePref(QUALITY_KEY, q);
}

export async function openExternalUrl(url: string): Promise<void> {
  if (!url) return;
  try {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({ url, presentationStyle: "fullscreen" });
      return;
    }
  } catch {}
  window.open(url, "_blank", "noopener,noreferrer");
}
