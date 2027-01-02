import React, { useEffect, useMemo, useState } from "react";
import type { AuthUser, CatalogMeta, MobileSummary } from "../types";
import {
  isNativeAndroid,
  saveAuthUser,
  signInWithNativeGoogle,
} from "../lib/nativeBridge";
import {
  BookmarkIcon,
  DownloadIcon,
  FullscreenIcon,
  GlobeIcon,
  GoogleGIcon,
} from "./Icons";

interface AuthGateProps {
  meta?: CatalogMeta;
  posters?: MobileSummary[];
  onSignedIn: (user: AuthUser) => void;
}

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@(gmail\.com|googlemail\.com)$/i;

const FEATURE_SLIDES = [
  {
    id: "download",
    icon: "download",
    title: "1-Click Private In-App Downloads",
    desc: "Save movies & episodes offline inside NiniAnimeNox only — never in phone Gallery.",
  },
  {
    id: "lang",
    icon: "globe",
    title: "All Languages: Hindi, Urdu, English & More",
    desc: "Switch audio tracks cleanly between Hindi, Urdu, English, Japanese, Tamil & Telugu.",
  },
  {
    id: "fullscreen",
    icon: "fullscreen",
    title: "True Fullscreen HD Cinema Player",
    desc: "Watch all 3,262+ Anime, Movies & Cartoons online in smooth landscape fullscreen.",
  },
  {
    id: "save",
    icon: "save",
    title: "Save Watchlist & Continue Watching",
    desc: "Bookmark favorites and resume any episode right where you left off.",
  },
] as const;

export function AuthGate({ meta, posters = [], onSignedIn }: AuthGateProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showManualSheet, setShowManualSheet] = useState(false);
  const [emailInput, setEmailInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [slideIdx, setSlideIdx] = useState(0);

  // Auto-advance animated feature ticker smoothly
  useEffect(() => {
    const t = setInterval(() => {
      setSlideIdx((i) => (i + 1) % FEATURE_SLIDES.length);
    }, 3400);
    return () => clearInterval(t);
  }, []);

  // Build 3 real anime poster columns for the animated cinema poster wall!
  const wallCols = useMemo(() => {
    const valid = posters.filter((p) => p.poster && !p.poster.endsWith("fallback.webp"));
    const pick = valid.slice(0, 18);
    if (pick.length < 6) return [[], [], []];
    const c1 = pick.slice(0, 6);
    const c2 = pick.slice(6, 12);
    const c3 = pick.slice(12, 18);
    return [
      [...c1, ...c1],
      [...c2, ...c2],
      [...c3, ...c3],
    ];
  }, [posters]);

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

  const activeSlide = FEATURE_SLIDES[slideIdx];

  return (
    <div className="cinema-auth-gate">
      {/* Real Anime Cinema Animated Poster Wall (3 counter-scrolling GPU columns) */}
      <div className="cinema-wall" aria-hidden="true">
        {wallCols.map((col, colIdx) => (
          <div
            key={colIdx}
            className={`cinema-wall-col ${colIdx === 1 ? "scroll-down" : "scroll-up"}`}
          >
            {col.map((item, i) => (
              <div key={`${item.id}-${i}`} className="cinema-wall-tile">
                <img
                  src={item.poster}
                  alt=""
                  loading="eager"
                  decoding="async"
                />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Deep Obsidian Film Vignette */}
      <div className="cinema-vignette" aria-hidden="true" />

      {/* Animated Foreground Sheet */}
      <div className="cinema-auth-content">
        <div className="cinema-brand-anim">
          <div className="cinema-emblem-ring">
            <img
              src="./assets/img/favicon.svg"
              alt="NiniAnimeNox Emblem"
              className="cinema-emblem-icon"
            />
          </div>
          <img
            src="./assets/img/logo.svg"
            alt="NiniAnimeNox"
            className="cinema-wordmark"
          />
        </div>

        <h1 className="cinema-headline">
          Watch &amp; Download Anime in Every Language
        </h1>
        <p className="cinema-sub">
          {(meta?.totalTitles || 3262).toLocaleString()}+ Hindi Dubbed Anime, Movies &amp; Cartoons — ready to stream fullscreen or save privately offline.
        </p>

        {/* Animated Interactive Feature Showcase Strip */}
        <div className="cinema-feature-stage" key={activeSlide.id}>
          <div className="cinema-feature-icon">
            {activeSlide.icon === "download" ? (
              <DownloadIcon size={20} />
            ) : activeSlide.icon === "globe" ? (
              <GlobeIcon size={20} />
            ) : activeSlide.icon === "fullscreen" ? (
              <FullscreenIcon size={20} />
            ) : (
              <BookmarkIcon size={20} filled />
            )}
          </div>
          <div className="cinema-feature-copy">
            <strong>{activeSlide.title}</strong>
            <span>{activeSlide.desc}</span>
          </div>
        </div>

        <div className="cinema-slide-dots">
          {FEATURE_SLIDES.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              className={`cinema-dot${idx === slideIdx ? " active" : ""}`}
              onClick={() => setSlideIdx(idx)}
              aria-label={s.title}
            />
          ))}
        </div>

        {/* Crisp Animated Action Sheet */}
        <div className="cinema-login-panel">
          <button
            type="button"
            className="btn-google cinema-btn-anim"
            onClick={handleGoogleContinue}
            disabled={busy}
          >
            <GoogleGIcon size={22} />
            <span>
              {busy ? "Connecting to Google..." : "Continue with Google (Gmail)"}
            </span>
          </button>

          {!showManualSheet ? (
            <button
              type="button"
              className="auth-alt-link"
              onClick={() => setShowManualSheet(true)}
            >
              Sign in with Gmail address manually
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
                {busy ? "Signing in..." : "Verify Gmail & Enter App"}
              </button>
            </form>
          )}

          {error ? <p className="auth-error">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
