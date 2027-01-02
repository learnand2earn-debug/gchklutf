#!/usr/bin/env node
// Publishes a lightweight Over-The-Air (OTA) update bundle (mobile-app/ota/manifest.json + bundle.zip)
// Push to GitHub main -> every installed NiniAnimeNox phone gets an Update Notification & updates in-app!

import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MOBILE_ROOT = path.resolve(__dirname, "..");
const DIST_DIR = path.join(MOBILE_ROOT, "dist");
const OTA_DIR = path.join(MOBILE_ROOT, "ota");
const STAGE_DIR = path.join(OTA_DIR, ".stage");
const MANIFEST_PATH = path.join(OTA_DIR, "manifest.json");
const ZIP_PATH = path.join(OTA_DIR, "bundle.zip");

const args = process.argv.slice(2);
const notesArg = args.find((a) => a.startsWith("--notes="));
const verArg = args.find((a) => a.startsWith("--version="));
const keepSameVersion = args.includes("--init");

fs.mkdirSync(OTA_DIR, { recursive: true });

// 1. Build latest mobile bundle + data
console.log("[publish-ota] Building latest mobile bundle...");
execSync("npm run build", { cwd: MOBILE_ROOT, stdio: "inherit" });

// 2. Stage lightweight OTA payload (all UI JS/CSS/fonts/img + catalog index/collections/meta/redirects)
// Heavy posters & unchanged detail shards stay transparently served from APK assets!
fs.rmSync(STAGE_DIR, { recursive: true, force: true });
fs.mkdirSync(path.join(STAGE_DIR, "assets"), { recursive: true });
fs.mkdirSync(path.join(STAGE_DIR, "data"), { recursive: true });

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name);
    const d = path.join(dst, ent.name);
    if (ent.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

// Copy index.html + Vite JS/CSS bundles + fonts + brand images (excluding posters)
fs.copyFileSync(path.join(DIST_DIR, "index.html"), path.join(STAGE_DIR, "index.html"));
for (const ent of fs.readdirSync(path.join(DIST_DIR, "assets"), { withFileTypes: true })) {
  if (ent.name === "posters") continue;
  const s = path.join(DIST_DIR, "assets", ent.name);
  const d = path.join(STAGE_DIR, "assets", ent.name);
  if (ent.isDirectory()) copyDir(s, d);
  else fs.copyFileSync(s, d);
}
for (const f of ["summaries.json", "collections.json", "meta.json", "redirects.json"]) {
  const s = path.join(DIST_DIR, "data", f);
  if (fs.existsSync(s)) fs.copyFileSync(s, path.join(STAGE_DIR, "data", f));
}

// 3. Zip staging folder cleanly
if (fs.existsSync(ZIP_PATH)) fs.unlinkSync(ZIP_PATH);
execSync(
  `powershell -NoProfile -Command "Compress-Archive -Path '${STAGE_DIR}\\*' -DestinationPath '${ZIP_PATH}' -Force"`,
  { stdio: "inherit" }
);
fs.rmSync(STAGE_DIR, { recursive: true, force: true });

const sizeKb = Math.max(1, Math.round(fs.statSync(ZIP_PATH).size / 1024));

// 4. Write manifest.json
let prev = { otaVersion: 1, versionName: "1.1.0" };
if (fs.existsSync(MANIFEST_PATH)) {
  try {
    prev = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  } catch {}
}

const nextOtaVersion = keepSameVersion ? 1 : (prev.otaVersion || 1) + 1;
let nextVersionName = verArg ? verArg.split("=")[1] : "";
if (!nextVersionName) {
  if (keepSameVersion) {
    nextVersionName = "1.1.0";
  } else {
    const parts = String(prev.versionName || "1.1.0").split(".").map((n) => parseInt(n, 10) || 0);
    while (parts.length < 3) parts.push(0);
    parts[2] += 1;
    nextVersionName = parts.join(".");
  }
}

const releaseNotes = notesArg
  ? notesArg.split("=").slice(1).join("=")
  : "Updated designer typography, latest daily anime episodes, and live streaming improvements.";

const manifest = {
  otaVersion: nextOtaVersion,
  versionName: nextVersionName,
  publishedAt: new Date().toISOString(),
  sizeKb,
  releaseNotes,
  bundleUrl:
    "https://raw.githubusercontent.com/learnand2earn-debug/gchklutf/main/mobile-app/ota/bundle.zip",
};

fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n");
console.log("[publish-ota] Published:", JSON.stringify(manifest));
