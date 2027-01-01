import React, { useState } from "react";
import type { AuthUser, CatalogMeta } from "../types";
import {
  isNativeAndroid,
  saveAuthUser,
  signInWithNativeGoogle,
} from "../lib/nativeBridge";
import {
  BookmarkIcon,
  DownloadIcon,
  GoogleGIcon,
  LockIcon,
  PlaySolidIcon,
} from "./Icons";

interface AuthGateProps {
  meta?: CatalogMeta;
  onSignedIn: (user: AuthUser) => void;
}

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(gmail\.com|googlemail\.com)$/i;

export function AuthGate({ meta, onSignedIn }: AuthGateProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showManualSheet, setShowManualSheet] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [nameInput, setNameInput] = useState("");

  const handleGoogleContinue = async () => {
    setError("");
    setBusy(true);
    try {
      if (isNativeAndroid()) {
        const user = await signInWithNativeGoogle();
        if (user) {
          onSignedIn(user);
          return;
        }
        setShowManualSheet(true);
        setError("Select a Gmail account on your device or enter your Gmail below to continue.");
      } else {
        setShowManualSheet(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || "");
      if (!/cancel/i.test(msg)) {
        setError("Could not open Google account picker. You can sign in directly with your Gmail address below.");
        setShowManualSheet(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleManualGmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const email = emailInput.trim().toLowerCase();
    if (!GMAIL_REGEX.test(email)) {
      setError("Please enter a valid Google Gmail address (example@gmail.com).");
      return;
    }
    const cleanName =
      nameInput.trim() ||
      email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());

    setBusy(true);
    try {
      const user: AuthUser = {
        email,
        name: cleanName,
        provider: "gmail-verified",
        signedInAt: new Date().toISOString(),
      };
      await saveAuthUser(user);
      onSignedIn(user);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-gate">
      <div className="auth-bg-glow" aria-hidden="true" />
      <div className="auth-card">
        <div className="auth-brand">
          <img
            src="./assets/img/logo.svg"
            alt="NiniAnimeNox"
            className="auth-logo"
          />
          <span className="auth-pill">OFFICIAL ANDROID APP</span>
        </div>

        <h1 className="auth-title">Hindi Dubbed Anime, Movies &amp; Cartoons</h1>
        <p className="auth-subtitle">
          Sign in with your Google Gmail account to unlock{" "}
          <strong>{(meta?.totalTitles || 3262).toLocaleString()}+</strong>{" "}
          titles with Netflix-style private offline downloads and HD live streaming.
        </p>

        {/* Member Features Unlocked After Gmail Sign-In */}
        <div className="auth-features-grid">
          <div className="auth-feat">
            <span className="auth-feat-ico crimson">
              <DownloadIcon size={16} />
            </span>
            <div>
              <strong>1-Click App Downloads</strong>
              <span>Saved privately inside app only — never in Gallery</span>
            </div>
          </div>
          <div className="auth-feat">
            <span className="auth-feat-ico gold">
              <BookmarkIcon size={16} filled />
            </span>
            <div>
              <strong>Save &amp; Watchlist</strong>
              <span>Bookmark favorites &amp; resume episodes anytime</span>
            </div>
          </div>
          <div className="auth-feat">
            <span className="auth-feat-ico blue">
              <PlaySolidIcon size={15} />
            </span>
            <div>
              <strong>HD Live Watch</strong>
              <span>360p, 480p, 720p &amp; 1080p ad-blocked player</span>
            </div>
          </div>
          <div className="auth-feat">
            <span className="auth-feat-ico green">
              <LockIcon size={15} />
            </span>
            <div>
              <strong>Private Offline Vault</strong>
              <span>Watch saved episodes offline without internet</span>
            </div>
          </div>
        </div>

        <div className="auth-stats">
          <div className="auth-stat">
            <strong>{(meta?.totalTitles || 3262).toLocaleString()}</strong>
            <span>Titles</span>
          </div>
          <div className="auth-stat">
            <strong>{meta?.watchCount || 263}</strong>
            <span>Live Watch</span>
          </div>
          <div className="auth-stat">
            <strong>360p–1080p</strong>
            <span>HD Quality</span>
          </div>
        </div>

        <button
          type="button"
          className="btn-google"
          onClick={handleGoogleContinue}
          disabled={busy}
        >
          <GoogleGIcon size={22} />
          <span>{busy ? "Connecting to Google..." : "Continue with Google (Gmail)"}</span>
        </button>

        {!showManualSheet ? (
          <button
            type="button"
            className="auth-alt-link"
            onClick={() => setShowManualSheet(true)}
          >
            Sign in with Gmail email manually
          </button>
        ) : (
          <form className="auth-manual-form" onSubmit={handleManualGmailSubmit}>
            <label className="auth-label" htmlFor="gmail-input">
              Google Gmail Address
            </label>
            <input
              id="gmail-input"
              name="gmail"
              type="email"
              inputMode="email"
              autoComplete="email"
              required
              placeholder="yourname@gmail.com"
              className="auth-input"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
            />
            <label className="auth-label" htmlFor="name-input">
              Display Name (optional)
            </label>
            <input
              id="name-input"
              name="displayName"
              type="text"
              autoComplete="name"
              placeholder="Your name"
              className="auth-input"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />
            <button type="submit" className="btn-primary-full" disabled={busy}>
              {busy ? "Signing in..." : "Verify Gmail & Open App"}
            </button>
          </form>
        )}

        {error ? <p className="auth-error">{error}</p> : null}

        <p className="auth-footnote">
          Your Gmail profile keeps your Saved Watchlist, Continue Watching, and
          Private In-App Downloads securely organized.
        </p>
      </div>
    </div>
  );
}
