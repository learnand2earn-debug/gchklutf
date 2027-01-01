import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ninianimenox.app",
  appName: "NiniAnimeNox",
  webDir: "dist",
  backgroundColor: "#0d0f14",
  server: {
    androidScheme: "https",
    allowNavigation: [
      "*.vidly.pro",
      "vidly.pro",
      "*.vidfast.pro",
      "vidfast.pro",
      "*.playdrive.sbs",
      "playdrive.sbs",
      "*.vidgold.net",
      "*.pages.dev",
      "*.rousav.tech",
      "*.youtube.com",
      "*.youtube-nocookie.com",
      "*.googlevideo.com",
      "*.cloudflarestorage.com",
    ],
  },
  android: {
    backgroundColor: "#0d0f14",
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      launchAutoHide: true,
      backgroundColor: "#0d0f14",
      showSpinner: false,
      androidScaleType: "CENTER_INSIDE",
    },
    StatusBar: {
      style: "DARK",
      backgroundColor: "#0d0f14",
      overlaysWebView: false,
    },
  },
};

export default config;
