"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { AnimeStream } from "@/types/anime";
import { WatchlistToggleButton } from "@/components/WatchlistToggleButton";

interface WatchPlayerClientProps {
  animeId: number;
  animeTitle: string;
  dlCount: number;
  stream: AnimeStream;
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
  const [epQuery, setEpQuery] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  // Sync initial episode from ?ep= query param on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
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

  const currentEpisode = episodes[epIndex] || episodes[0];
  const servers = currentEpisode?.servers || [];
  const currentServer = servers[serverIndex] || servers[0];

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
        if (!q) return true;
        return (
          String(ep.number).toLowerCase().includes(q) ||
          (ep.label || "").toLowerCase().includes(q)
        );
      });
  }, [episodes, epQuery]);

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

  return (
    <div className="watch-layout">
      <div className="watch-main-col">
        <div className="watch-player-frame" id="watch-player">
          <iframe
            key={`${currentServer.url}-${reloadNonce}`}
            src={currentServer.url}
            title={`${displayTitle} – ${currentEpisode.label}`}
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
              {currentEpisode.label}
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
              <span className="mater-icons">skip_previous</span>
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
              <span className="mater-icons">skip_next</span>
            </button>

            <button
              type="button"
              className="watch-ctrl-btn"
              id="watch-reload"
              onClick={() => setReloadNonce((n) => n + 1)}
              title="Reload video player"
            >
              <span className="mater-icons">refresh</span>
              <span>Reload</span>
            </button>

            {dlCount > 0 ? (
              <Link
                className="watch-ctrl-btn watch-ctrl-accent"
                href={`/anime/${animeId}#downloads-panel`}
              >
                <span className="mater-icons">download</span>
                <span>Downloads ({dlCount})</span>
              </Link>
            ) : null}
          </div>
        </div>

        <div className="watch-server-bar">
          <div className="watch-now-box">
            <span className="watch-now-muted">You&apos;re watching</span>
            <strong className="watch-now-ep" id="watch-now-ep">
              {currentEpisode.label}
            </strong>
            <span className="watch-now-tip">
              Streaming on NiniAnimeNox &middot; Click Reload if the video takes a moment to buffer.
            </span>
          </div>

          <div className="watch-servers-row">
            <span className="watch-server-lbl">
              <span className="mater-icons">dns</span>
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
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="watch-quick-bar">
          <WatchlistToggleButton animeId={animeId} />
          <Link className="btn-secondary" href={`/anime/${animeId}`}>
            <span className="mater-icons">info</span>
            Anime Details &amp; Cast
          </Link>
          <Link className="btn-secondary" href="/search?watch=1">
            <span className="mater-icons">live_tv</span>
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
          <div className="watch-ep-search">
            <span className="mater-icons">search</span>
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
                    <span className="mater-icons watch-ep-play">play_arrow</span>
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
