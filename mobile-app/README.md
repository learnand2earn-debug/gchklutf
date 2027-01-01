# NiniAnimeNox — Android Mobile App (APK)

Standalone Android app (`com.ninianimenox.app`) built with Capacitor 6 + React 19 + TypeScript + Native Android Shell.

## Features
- **Mandatory Google / Gmail Login Gate:** Uses native Android Google Sign-In (`play-services-auth`) + Android System Google Account Picker (`com.google` accounts) so users sign in with their Gmail before entering the app.
- **Complete Bundled Catalog:** All 3,262+ titles (Anime, Movies, Cartoon), 263 verified live streams (7,104+ episodes), 120,119+ download links, and localized posters sharded into fast chunks bundled directly inside the APK.
- **Official NiniAnimeNox Branding:** Exact Night-Fox Crimson Prism adaptive launcher icon, Obsidian `#0d0f14` splash screen, and logo.
- **Live Watch Player:** `360p / 480p / 720p / 1080p` quality selector, Server switcher, Season tabs, Episode grid, Continue Watching history, and automatic Landscape Fullscreen video support.
- **Multi-Dub Company Downloads:** Filter by Dub Company (`Official Hindi Dub`, `Crunchyroll`, `Sony YAY!`, `Hungama`, `Netflix`, etc.) and quality (`360p`–`1080p`), opening links cleanly in Android's browser/download manager.

## Rebuild APK After Daily Catalog Updates
```powershell
powershell -ExecutionPolicy Bypass -File .\mobile-app\scripts\build-apk.ps1
```

## Optional: Enable Full Google Cloud OAuth Verification
1. Create a free Android OAuth 2.0 Client ID in Google Cloud Console with package name `com.ninianimenox.app` and your release keystore's **SHA-1** fingerprint.
2. Paste your Web Client ID into `mobile-app/android/app/src/main/res/values/strings.xml` under `google_web_client_id`.
3. Re-run `mobile-app/scripts/build-apk.ps1`.
