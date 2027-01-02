import React from "react";
import type { OtaProgressEvent, UpdateCheckResult } from "../lib/liveUpdater";
import { RefreshIcon } from "./Icons";

interface UpdateModalProps {
  update: UpdateCheckResult;
  progress: OtaProgressEvent | null;
  applying: boolean;
  onApply: () => void;
  onDismiss: () => void;
}

export function UpdateModal({
  update,
  progress,
  applying,
  onApply,
  onDismiss,
}: UpdateModalProps) {
  const sizeText =
    update.sizeKb && update.sizeKb > 0
      ? update.sizeKb >= 1024
        ? `${(update.sizeKb / 1024).toFixed(1)} MB`
        : `${update.sizeKb} KB`
      : "Quick In-App Patch";

  return (
    <div className="update-backdrop" role="dialog" aria-modal="true" aria-label="App Update Available">
      <div className="update-modal-card">
        <div className="update-modal-head">
          <img
            src="./assets/img/favicon.svg"
            alt="NiniAnimeNox"
            className="update-modal-icon"
          />
          <div>
            <span className="update-pill">UPDATE AVAILABLE</span>
            <h2>NiniAnimeNox v{update.latestVersion}</h2>
          </div>
        </div>

        <p className="update-desc">
          {update.releaseNotes ||
            "New anime episodes, design improvements, and faster streaming are ready. Updates directly inside this app — no re-install needed!"}
        </p>

        <div className="update-meta-row">
          <span>Installed: v{update.currentVersion}</span>
          <span>New: v{update.latestVersion}</span>
          <span>Size: {sizeText}</span>
        </div>

        {applying || progress ? (
          <div className="update-progress-wrap">
            <div className="vault-prog-top">
              <strong>{progress?.message || "Downloading update..."}</strong>
              <span>{progress?.percent ?? 10}%</span>
            </div>
            <div className="vault-bar-track">
              <div
                className="vault-bar-fill"
                style={{ width: `${Math.max(8, progress?.percent ?? 10)}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="update-actions">
            <button
              type="button"
              className="btn-watch-live"
              style={{ flex: 1 }}
              onClick={onApply}
            >
              <RefreshIcon size={17} />
              <span>Update Now (In-App)</span>
            </button>
            <button
              type="button"
              className="btn-secondary-cta"
              style={{ padding: "0 16px" }}
              onClick={onDismiss}
            >
              Later
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
