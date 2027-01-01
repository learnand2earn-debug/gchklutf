import React, { useEffect, useMemo, useState } from "react";
import type { MobileStream, MobileSummary, WatchHistoryItem } from "../types";
import { loadAnimeStream } from "../lib/catalog";
import {
  loadPreferredQuality,
  openExternalUrl,
  savePreferredQuality,
} from "../lib/nativeBridge";
import { BackIcon, BookmarkIcon, RefreshIcon } from "./Icons";

interface WatchPlayerViewProps {
  animeId: number;
  initialEpIndex?: number;
  summary?: MobileSummary;
  inWatchlist: boolean;
  onToggleWatchlist: (id: number) => void;
  onBack: () => void;
  onOpenDetail: (id: number) => void;
  onRecordHistory: (item: WatchHistoryItem) => void;
}

type QualityId = "360p" | "480p" | "720p" | "1080p";

const QUALITIES: { id: QualityId; label: string; sub: string }[] = [
  { id: "360p", label: "360p", sub: "Data Saver" },
  { id: "480p", label: "480p", sub: "SD" },
  { id: "720p", label: "720p", sub: "HD" },
  { id: "1080p", label: "1080p", sub: "Full HD" },
];

function applyQuality(rawUrl: string, quality: QualityId): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    // Apply native YouTube quality hint; keep third-party HLS embed URLs untouched so players never 403/break
    if (host.includes("youtube.com") || host.includes("youtube-nocookie.com")) {
      const vqMap: Record<QualityId, string> = {
        "360p": "medium",
        "480p": "large",
        "720p": "hd720",
        "1080p": "hd1080",
      };
      parsed.searchParams.set("vq", vqMap[quality]);
      parsed.searchParams.set("rel", "0");
      return parsed.toString();
    }
    return rawUrl;
  } catch {
    return rawUrl;
  }
}

export function WatchPlayerView({
  animeId,
  initialEpIndex = 0,
  summary,
  inWatchlist,
  onToggleWatchlist,
  onBack,
  onOpenDetail,
  onRecordHistory,
}: WatchPlayerViewProps) {
  const [stream, setStream] = useState<MobileStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [epIndex, setEpIndex] = useState(initialEpIndex);
  const [serverIndex, setServerIndex] = useState(0);
  const [quality, setQuality] = useState<QualityId>("720p");
  const [selectedSeason, setSelectedSeason] = useState("All");
  const [epFilter, setEpFilter] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    loadPreferredQuality().then(setQuality);
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setEpIndex(initialEpIndex);
    setServerIndex(0);
    setSelectedSeason("All");
    setEpFilter("");
    loadAnimeStream(animeId).then((res) => {
      if (!alive) return;
      setStream(res);
      if (res && res.episodes && initialEpIndex >= res.episodes.length) {
        setEpIndex(0);
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [animeId, initialEpIndex]);

  const episodes = stream?.episodes || [];
  const currentEp = episodes[epIndex] || episodes[0];
  const servers = currentEp?.servers || [];
  const currentServer = servers[serverIndex] || servers[0];

  useEffect(() => {
    if (!currentEp || !summary) return;
    onRecordHistory({
      id: animeId,
      title: summary.en || summary.nt,
      poster: summary.poster,
      epIndex,
      epLabel: currentEp.label || `Episode ${currentEp.number}`,
      updatedAt: Date.now(),
    });
  }, [animeId, epIndex, currentEp?.key]);

  const seasons = useMemo(() => {
    const set = new Set<string>();
    for (const ep of episodes) {
      if (ep.season) set.add(ep.season);
    }
    return [...set];
  }, [episodes]);

  const visibleEpisodes = useMemo(() => {
    const q = epFilter.trim().toLowerCase();
    return episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter(({ ep }) => {
        if (selectedSeason !== "All" && ep.season !== selectedSeason) return false;
        if (!q) return true;
        return (
          String(ep.number).toLowerCase().includes(q) ||
          (ep.label || "").toLowerCase().includes(q)
        );
      });
  }, [episodes, selectedSeason, epFilter]);

  const handleQualityChange = (q: QualityId) => {
    setQuality(q);
    setReloadNonce((n) => n + 1);
    void savePreferredQuality(q);
  };

  const iframeSrc = currentServer ? applyQuality(currentServer.url, quality) : "";
  const isYouTube = /youtube\.com|youtu\.be/i.test(iframeSrc);

  return (
    <div className="watch-screen">
      <div className="detail-topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Go back">
          <BackIcon />
        </button>
        <span className="detail-topbar-title">
          {summary?.en || stream?.title || "Live Watch"}
        </span>
        <button
          type="button"
          className={`icon-btn${inWatchlist ? " active-gold" : ""}`}
          onClick={() => onToggleWatchlist(animeId)}
          aria-label="Watchlist"
        >
          <BookmarkIcon filled={inWatchlist} />
        </button>
      </div>

      <div className="player-shell">
        {loading ? (
          <div className="player-placeholder">Loading stream player...</div>
        ) : !iframeSrc ? (
          <div className="player-placeholder">
            Stream unavailable. Try Download Links on the anime page.
          </div>
        ) : (
          <iframe
            key={`${animeId}-${epIndex}-${serverIndex}-${quality}-${reloadNonce}`}
            src={iframeSrc}
            title={`${summary?.en || "Anime"} ${currentEp?.label || ""}`}
            className="player-iframe"
            allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
            referrerPolicy={isYouTube ? "strict-origin-when-cross-origin" : "no-referrer"}
          />
        )}
      </div>

      <div className="watch-controls-wrap">
        <div className="watch-ep-bar">
          <div>
            <div className="watch-now-playing">
              {currentEp ? currentEp.label || `Episode ${currentEp.number}` : "Select Episode"}
            </div>
            <div className="watch-now-sub">
              {summary?.en || stream?.title} · {quality}
            </div>
          </div>
          <div className="watch-nav-btns">
            <button
              type="button"
              className="mini-btn"
              disabled={epIndex <= 0}
              onClick={() => {
                setEpIndex((i) => Math.max(0, i - 1));
                setServerIndex(0);
              }}
            >
              Prev
            </button>
            <button
              type="button"
              className="mini-btn primary"
              disabled={epIndex >= episodes.length - 1}
              onClick={() => {
                setEpIndex((i) => Math.min(episodes.length - 1, i + 1));
                setServerIndex(0);
              }}
            >
              Next
            </button>
          </div>
        </div>

        <div className="control-block">
          <div className="control-label-row">
            <span className="control-label">Video Quality</span>
            <div className="watch-mini-actions">
              {iframeSrc ? (
                <button
                  type="button"
                  className="reload-btn"
                  onClick={() => void openExternalUrl(iframeSrc)}
                >
                  Open External
                </button>
              ) : null}
              <button
                type="button"
                className="reload-btn"
                onClick={() => setReloadNonce((n) => n + 1)}
              >
                <RefreshIcon size={14} /> Reload
              </button>
            </div>
          </div>
          <div className="quality-grid">
            {QUALITIES.map((q) => (
              <button
                key={q.id}
                type="button"
                className={`quality-btn${quality === q.id ? " active" : ""}`}
                onClick={() => handleQualityChange(q.id)}
              >
                <strong>{q.label}</strong>
                <span>{q.sub}</span>
              </button>
            ))}
          </div>
        </div>

        {servers.length > 0 ? (
          <div className="control-block">
            <div className="control-label">Streaming Servers</div>
            <div className="chip-scroll">
              {servers.map((srv, idx) => (
                <button
                  key={`${srv.name}-${idx}`}
                  type="button"
                  className={`filter-pill${serverIndex === idx ? " active" : ""}`}
                  onClick={() => {
                    setServerIndex(idx);
                    setReloadNonce(0);
                  }}
                >
                  {srv.name || `Server ${idx + 1}`}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {summary && summary.dlCount > 0 ? (
          <button
            type="button"
            className="btn-outline-full"
            onClick={() => onOpenDetail(animeId)}
          >
            View All {summary.dlCount} Download Links &amp; Dubs
          </button>
        ) : null}

        {seasons.length > 1 ? (
          <div className="control-block">
            <div className="control-label">Seasons</div>
            <div className="chip-scroll">
              <button
                type="button"
                className={`filter-pill${selectedSeason === "All" ? " active" : ""}`}
                onClick={() => setSelectedSeason("All")}
              >
                All Seasons ({episodes.length})
              </button>
              {seasons.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`filter-pill${selectedSeason === s ? " active" : ""}`}
                  onClick={() => setSelectedSeason(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <div className="control-block">
          <div className="control-label-row">
            <span className="control-label">Episodes ({visibleEpisodes.length})</span>
            {episodes.length > 15 ? (
              <input
                id="ep-mini-search"
                name="episodeSearch"
                type="search"
                aria-label="Filter episodes"
                className="ep-mini-search"
                placeholder="Ep #"
                value={epFilter}
                onChange={(e) => setEpFilter(e.target.value)}
              />
            ) : null}
          </div>
          <div className="episodes-grid">
            {visibleEpisodes.map(({ ep, idx }) => (
              <button
                key={`${ep.key}-${idx}`}
                type="button"
                className={`ep-tile${idx === epIndex ? " active" : ""}`}
                onClick={() => {
                  setEpIndex(idx);
                  setServerIndex(0);
                  setReloadNonce(0);
                }}
              >
                <span className="ep-num">
                  {episodes.length === 1 && /movie/i.test(ep.label || "")
                    ? "Movie"
                    : ep.number}
                </span>
              </button>
            ))}
          </div>
          <p className="player-tip">
            Tip: If a server buffers, tap another Server or switch Quality (360p–1080p) above.
          </p>
        </div>
      </div>
    </div>
  );
}
