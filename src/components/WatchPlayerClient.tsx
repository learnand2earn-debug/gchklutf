"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { AnimeStream } from "@/types/anime";
import { WatchlistToggleButton } from "@/components/WatchlistToggleButton";
import { Icon } from "@/components/Icon";

interface WatchPlayerClientProps {
  animeId: number;
  animeTitle: string;
  dlCount: number;
  stream: AnimeStream;
}

type QualityOption = {
  id: "360p" | "480p" | "720p" | "1080p";
  label: string;
  tag: string;
};

const QUALITY_OPTIONS: QualityOption[] = [
  { id: "360p", label: "360p", tag: "Data Saver" },
  { id: "480p", label: "480p", tag: "SD" },
  { id: "720p", label: "720p", tag: "HD" },
  { id: "1080p", label: "1080p", tag: "Full HD" },
];

const QUALITY_STORAGE_KEY = "ninianimenox_watch_quality_v1";

function applyQualityToEmbedUrl(rawUrl: string, quality: string): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    // Apply native YouTube quality hint; keep strict third-party HLS embed URLs untouched
    if (host.includes("youtube.com") || host.includes("youtube-nocookie.com")) {
      const vqMap: Record<string, string> = {
        "360p": "medium",
        "480p": "large",
        "720p": "hd720",
        "1080p": "hd1080",
      };
      parsed.searchParams.set("vq", vqMap[quality] || "hd720");
      parsed.searchParams.set("rel", "0");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

export function WatchPlayerClient({
  animeId,
  animeTitle,
  dlCount,
  stream,
}: WatchPlayerClientProps) {
  const episodes = stream.episodes || [];
  const [epIndex, setEpIndex] = useState(0);
  const [serverIndex, setServerIndex] = useState(0);
  const [quality, setQuality] = useState<QualityOption["id"]>("720p");
  const [selectedSeason, setSelectedSeason] = useState<string>("All");
  const [epQuery, setEpQuery] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  // Restore saved video quality preference & ?ep= query param on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedQ = localStorage.getItem(QUALITY_STORAGE_KEY);
      if (savedQ === "360p" || savedQ === "480p" || savedQ === "720p" || savedQ === "1080p") {
        setQuality(savedQ);
      }
    } catch {
      // Ignore storage errors
    }

    const sp = new URLSearchParams(window.location.search);
    const epParam = sp.get("ep");
    if (epParam) {
      const idx = episodes.findIndex(
        (e) =>
          String(e.key) === epParam ||
          String(e.number) === epParam
      );
      if (idx !== -1) {
        setEpIndex(idx);
        setServerIndex(0);
      }
    }
  }, [episodes]);

  const seasons = useMemo(() => {
    const s = new Set<string>();
    for (const ep of episodes) {
      if (ep.season) s.add(ep.season);
    }
    return Array.from(s);
  }, [episodes]);

  const currentEpisode = episodes[epIndex] || episodes[0];
  const servers = currentEpisode?.servers || [];
  const currentServer = servers[serverIndex] || servers[0];

  const handleQualityChange = (q: QualityOption["id"]) => {
    setQuality(q);
    setReloadNonce((n) => n + 1);
    try {
      localStorage.setItem(QUALITY_STORAGE_KEY, q);
    } catch {
      // Ignore storage errors
    }
  };

  const selectEpisode = (idx: number) => {
    if (idx < 0 || idx >= episodes.length) return;
    setEpIndex(idx);
    setServerIndex(0);
    setReloadNonce(0);
    if (typeof window !== "undefined") {
      const target = episodes[idx];
      const url = new URL(window.location.href);
      url.searchParams.set("ep", String(target.key || target.number));
      window.history.replaceState(null, "", url.toString());
    }
  };

  const filteredEpisodes = useMemo(() => {
    const q = epQuery.trim().toLowerCase();
    return episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter(({ ep }) => {
        if (selectedSeason !== "All" && ep.season && ep.season !== selectedSeason) {
          return false;
        }
        if (!q) return true;
        return (
          String(ep.number).toLowerCase().includes(q) ||
          (ep.label || "").toLowerCase().includes(q)
        );
      });
  }, [episodes, epQuery, selectedSeason]);

  if (!currentEpisode || !currentServer) {
    return (
      <div className="no-results">
        No stream episodes are currently available for this title.
      </div>
    );
  }

  const hasPrev = epIndex > 0;
  const hasNext = epIndex < episodes.length - 1;
  const displayTitle = stream.title || animeTitle;
  const activeQualityMeta =
    QUALITY_OPTIONS.find((opt) => opt.id === quality) || QUALITY_OPTIONS[2];
  const embedSrc = applyQualityToEmbedUrl(currentServer.url, quality);

  return (
    <div className="watch-layout">
      <div className="watch-main-col">
        <div className="watch-player-frame" id="watch-player">
          <iframe
            key={`${embedSrc}-${reloadNonce}`}
            src={embedSrc}
            title={`${displayTitle} – ${currentEpisode.label} (${quality})`}
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
            referrerPolicy="origin-when-cross-origin"
            scrolling="no"
          />
        </div>

        <div className="watch-toolbar">
          <div className="watch-title-group">
            <h1 className="watch-title">{displayTitle}</h1>
            <span className="watch-ep-pill">
              <span className="live-dot" />
              {currentEpisode.label} &middot; {activeQualityMeta.label}
            </span>
          </div>

          <div className="watch-controls">
            <button
              type="button"
              className="watch-ctrl-btn"
              id="watch-prev"
              disabled={!hasPrev}
              onClick={() => selectEpisode(epIndex - 1)}
              title="Previous episode"
            >
              <Icon name="skip_previous" />
              <span>Prev</span>
            </button>

            <button
              type="button"
              className="watch-ctrl-btn"
              id="watch-next"
              disabled={!hasNext}
              onClick={() => selectEpisode(epIndex + 1)}
              title="Next episode"
            >
              <span>Next</span>
              <Icon name="skip_next" />
            </button>

            <button
              type="button"
              className="watch-ctrl-btn"
              id="watch-reload"
              onClick={() => setReloadNonce((n) => n + 1)}
              title="Reload video player"
            >
              <Icon name="refresh" />
              <span>Reload</span>
            </button>

            {dlCount > 0 ? (
              <Link
                className="watch-ctrl-btn watch-ctrl-accent"
                href={`/anime/${animeId}#downloads-panel`}
              >
                <Icon name="download" />
                <span>Downloads ({dlCount})</span>
              </Link>
            ) : null}
          </div>
        </div>

        <div className="watch-server-bar">
          <div className="watch-now-box">
            <span className="watch-now-muted">You&apos;re watching</span>
            <strong className="watch-now-ep" id="watch-now-ep">
              {currentEpisode.label} &mdash; {activeQualityMeta.label} ({activeQualityMeta.tag})
            </strong>
            <span className="watch-now-tip">
              Streaming on NiniAnimeNox &middot; Pick 360p or 480p for fast mobile streaming, or use the player gear icon if available.
            </span>
          </div>

          <div className="watch-servers-row" id="watch-quality-row">
            <span className="watch-server-lbl">
              <Icon name="tv" />
              Quality:
            </span>
            <div className="watch-server-pills" role="group" aria-label="Video quality">
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`watch-srv-btn watch-q-btn${quality === opt.id ? " active" : ""}`}
                  aria-pressed={quality === opt.id}
                  onClick={() => handleQualityChange(opt.id)}
                >
                  <span>{opt.label}</span>
                  <small className="watch-q-tag">{opt.tag}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="watch-servers-row">
            <span className="watch-server-lbl">
              <Icon name="dns" />
              Server:
            </span>
            <div className="watch-server-pills">
              {servers.map((srv, sIdx) => (
                <button
                  key={`${srv.name}-${sIdx}`}
                  type="button"
                  className={`watch-srv-btn${sIdx === serverIndex ? " active" : ""}`}
                  onClick={() => {
                    setServerIndex(sIdx);
                    setReloadNonce(0);
                  }}
                >
                  {srv.name}
                  {srv.dub && servers.length > 1 ? (
                    <small className="watch-q-tag">{srv.dub.replace(" Hindi Dub", "")}</small>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="watch-quick-bar">
          <WatchlistToggleButton animeId={animeId} />
          <Link className="btn-secondary" href={`/anime/${animeId}`}>
            <Icon name="info" />
            Anime Details &amp; Dubs
          </Link>
          <Link className="btn-secondary" href="/search?watch=1">
            <Icon name="live_tv" />
            All Live Streams
          </Link>
        </div>
      </div>

      <aside className="watch-ep-sidebar" aria-label="Episode list">
        <div className="watch-ep-head">
          <div className="watch-ep-head-title">
            <h2>Episode Lists</h2>
            <span className="dl-badge-cnt">{episodes.length}</span>
          </div>
          {seasons.length > 1 ? (
            <div className="watch-season-tabs" role="tablist" aria-label="Seasons">
              <button
                type="button"
                className={`watch-season-btn${selectedSeason === "All" ? " active" : ""}`}
                onClick={() => setSelectedSeason("All")}
              >
                All
              </button>
              {seasons.map((sn) => (
                <button
                  key={sn}
                  type="button"
                  className={`watch-season-btn${selectedSeason === sn ? " active" : ""}`}
                  onClick={() => setSelectedSeason(sn)}
                >
                  {sn}
                </button>
              ))}
            </div>
          ) : null}
          <div className="watch-ep-search">
            <Icon name="search" />
            <input
              id="ep-search-input"
              type="text"
              placeholder="Episode number..."
              aria-label="Filter episodes"
              value={epQuery}
              onChange={(e) => setEpQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="watch-ep-list" id="watch-ep-list">
          {filteredEpisodes.length > 0 ? (
            filteredEpisodes.map(({ ep, idx }) => {
              const active = idx === epIndex;
              return (
                <button
                  key={`${ep.key}-${idx}`}
                  type="button"
                  className={`watch-ep-item${active ? " active" : ""}`}
                  onClick={() => selectEpisode(idx)}
                >
                  <span className="watch-ep-num">{ep.number}</span>
                  <span className="watch-ep-label clamp1">{ep.label}</span>
                  {active ? (
                    <Icon name="play_arrow" className="watch-ep-play" />
                  ) : null}
                </button>
              );
            })
          ) : (
            <div className="watch-ep-empty">No episode matches &ldquo;{epQuery}&rdquo;.</div>
          )}
        </div>
      </aside>
    </div>
  );
}
