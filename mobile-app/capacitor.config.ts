import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ninianimenox.app",
  appName: "NiniAnimeNox",
  webDir: "dist",
  backgroundColor: "#0d0f14",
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
