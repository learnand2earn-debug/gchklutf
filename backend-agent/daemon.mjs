#!/usr/bin/env node
// Hidden 24-Hour Background Daemon for NiniAnimeNox Auto-Sync Agent
// Usage: npm run agent:daemon
// Optional env vars:
//   SYNC_INTERVAL_HOURS=24   (default 24 hours)
//   SYNC_AUTO_REBUILD=1      (run `npm run build` automatically when new anime are added)

import { spawn } from "node:child_process";
import path from "node:path";

const INTERVAL_HOURS = Math.max(1, Number(process.env.SYNC_INTERVAL_HOURS || 24));
const INTERVAL_MS = INTERVAL_HOURS * 60 * 60 * 1000;
const AUTO_REBUILD = process.env.SYNC_AUTO_REBUILD === "1";

const scriptPath = path.join(process.cwd(), "backend-agent/sync-agent.mjs");

function runSyncCycle() {
  return new Promise((resolve) => {
    const args = [scriptPath, "--repair-posters"];
    if (AUTO_REBUILD) args.push("--rebuild");
    console.log(`[Daemon ${new Date().toISOString()}] Starting 24h backend sync cycle...`);
    const child = spawn(process.execPath, args, {
      cwd: process.cwd(),
      stdio: "inherit",
    });
    child.on("close", (code) => {
      console.log(
        `[Daemon ${new Date().toISOString()}] Cycle finished with exit code ${code}. Next check in ${INTERVAL_HOURS}h.`
      );
      resolve(code);
    });
    child.on("error", (err) => {
      console.error(`[Daemon] Failed to start sync-agent:`, err);
      resolve(1);
    });
  });
}

async function loop() {
  while (true) {
    await runSyncCycle();
    await new Promise((r) => setTimeout(r, INTERVAL_MS));
  }
}

loop();
