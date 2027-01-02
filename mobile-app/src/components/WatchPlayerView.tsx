import React, { useEffect, useMemo, useState } from "react";
import type {
  DownloadProgressEvent,
  MobileAnimeDetail,
  MobileStream,
  MobileSummary,
  OfflineVaultItem,
  StreamServer,
  WatchHistoryItem,
} from "../types";
import { loadAnimeDetail, loadAnimeStream } from "../lib/catalog";
import { resolveRuntimeStream } from "../lib/runtimeStreamResolver";
import {
  loadPreferredQuality,
  openExternalUrl,
  savePreferredQuality,
} from "../lib/nativeBridge";
import {
  AUDIO_LANGUAGES,
  type AudioLangId,
  loadPreferredLanguage,
  playOfflineDownload,
  resolveDownloadCandidates,
  savePreferredLanguage,
  setNativeFullscreen,
  startOfflineDownload,
} from "../lib/offlineVault";
import {
  BackIcon,
  BookmarkIcon,
  CheckIcon,
  DownloadIcon,
  ExitFullscreenIcon,
  FullscreenIcon,
  GlobeIcon,
  RefreshIcon,
} from "./Icons";

interface WatchPlayerViewProps {
  animeId: number;
  initialEpIndex?: number;
  summary?: MobileSummary;
  inWatchlist: boolean;
  downloadsByKey: Map<string, OfflineVaultItem>;
  activeProgress: Record<string, DownloadProgressEvent>;
  onToggleWatchlist: (id: number) => void;
  onBack: () => void;
  onOpenDetail: (id: number) => void;
  onRecordHistory: (item: WatchHistoryItem) => void;
  onRefreshVault: () => void;
  onToast: (msg: string) => void;
}

type QualityId = "360p" | "480p" | "720p" | "1080p";

const QUALITIES: { id: QualityId; label: string; sub: string }[] = [
  { id: "360p", label: "360p", sub: "Data Saver" },
  { id: "480p", label: "480p", sub: "SD" },
  { id: "720p", label: "720p", sub: "HD" },
  { id: "1080p", label: "1080p", sub: "Full HD" },
];

function applyPlayerPrefs(rawUrl: string, quality: QualityId): string {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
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

function pickBestServerIndexForLang(
  servers: StreamServer[],
  lang: AudioLangId
): number {
  if (!servers.length) return 0;
  // For Hindi / Urdu / Tamil / Telugu / Multi-Audio, prefer NoxPlay (PlayDrive multi-audio Hindi) if present, else Vidly HD!
  const wantsIndianLang =
    lang === "Hindi" ||
    lang === "Urdu" ||
    lang === "Tamil" ||
    lang === "Telugu" ||
    lang === "Multi-Audio";
  if (wantsIndianLang) {
    const noxIdx = servers.findIndex((s) => /playdrive\.sbs/i.test(s.url));
    if (noxIdx !== -1) return noxIdx;
  }
  const vidlyIdx = servers.findIndex((s) => /vidly\.pro/i.test(s.url));
  if (vidlyIdx !== -1) return vidlyIdx;
  const vfIdx = servers.findIndex((s) => /vidfast\.pro/i.test(s.url));
  if (vfIdx !== -1) return vfIdx;
  return 0;
}

export function WatchPlayerView({
  animeId,
  initialEpIndex = 0,
  summary,
  inWatchlist,
  downloadsByKey,
  activeProgress,
  onToggleWatchlist,
  onBack,
  onOpenDetail,
  onRecordHistory,
  onRefreshVault,
  onToast,
}: WatchPlayerViewProps) {
  const [stream, setStream] = useState<MobileStream | null>(null);
  const [detail, setDetail] = useState<MobileAnimeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [epIndex, setEpIndex] = useState(initialEpIndex);
  const [serverIndex, setServerIndex] = useState(0);
  const [quality, setQuality] = useState<QualityId>("720p");
  const [audioLang, setAudioLang] = useState<AudioLangId>("Hindi");
  const [selectedSeason, setSelectedSeason] = useState("All");
  const [epFilter, setEpFilter] = useState("");
  const [reloadNonce, setReloadNonce] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    Promise.all([loadPreferredQuality(), loadPreferredLanguage()]).then(
      ([q, l]) => {
        setQuality(q);
        setAudioLang(l);
      }
    );
  }, []);

  // Listen for Android hardware back button exiting native fullscreen
  useEffect(() => {
    const onExitFs = () => setIsFullscreen(false);
    window.addEventListener("ninianimenox:exit-fullscreen", onExitFs);
    return () => {
      window.removeEventListener("ninianimenox:exit-fullscreen", onExitFs);
      void setNativeFullscreen(false);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setEpIndex(initialEpIndex);
    setSelectedSeason("All");
    setEpFilter("");

    Promise.all([loadAnimeStream(animeId), loadAnimeDetail(animeId)]).then(
      async ([res, det]) => {
        let finalStream = res;
        // Universal Watch Online: if not pre-mapped in static shard, resolve live on demand!
        if ((!finalStream || !finalStream.episodes?.length) && summary) {
          finalStream = await resolveRuntimeStream(summary);
        }
        if (!alive) return;
        setStream(finalStream);
        setDetail(det);
        const safeEpIdx =
          finalStream && finalStream.episodes && initialEpIndex < finalStream.episodes.length
            ? initialEpIndex
            : 0;
        setEpIndex(safeEpIdx);
        const prefLang = await loadPreferredLanguage();
        const firstSrvs = finalStream?.episodes?.[safeEpIdx]?.servers || [];
        setServerIndex(pickBestServerIndexForLang(firstSrvs, prefLang));
        setLoading(false);
      }
    );
    return () => {
      alive = false;
    };
  }, [animeId, initialEpIndex, summary]);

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
        if (selectedSeason !== "All" && ep.season !== selectedSeason)
          return false;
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

  const handleLanguageChange = (lang: AudioLangId) => {
    setAudioLang(lang);
    void savePreferredLanguage(lang);
    const bestIdx = pickBestServerIndexForLang(servers, lang);
    setServerIndex(bestIdx);
    setReloadNonce((n) => n + 1);
    onToast(`Audio set to ${lang} — switch track in player Audio menu if needed`);
  };

  const toggleFullscreen = async () => {
    const next = !isFullscreen;
    setIsFullscreen(next);
    await setNativeFullscreen(next);
  };

  const iframeSrc = currentServer ? applyPlayerPrefs(currentServer.url, quality) : "";
  const isYouTube = /youtube\.com|youtu\.be/i.test(iframeSrc);

  const epKey =
    episodes.length > 1 ? `anime_${animeId}_ep_${epIndex}` : `anime_${animeId}_full`;
  const epSaved = downloadsByKey.get(epKey);
  const epProg = activeProgress[epKey];
  const isDownloading =
    epProg &&
    (epProg.status === "preparing" || epProg.status === "downloading");

  const handleSaveCurrentEpisode = async () => {
    if (epSaved) {
      const played = await playOfflineDownload(epKey);
      if (!played) onToast("Saved privately in App Downloads");
      return;
    }
    const epLabel = currentEp?.label || `Episode ${currentEp?.number || 1}`;
    const src = resolveDownloadCandidates({
      detail,
      stream,
      epIndex,
      quality,
      lang: audioLang,
    });
    const embedList = currentServer?.url
      ? [currentServer.url, ...src.embedUrls.filter((u) => u !== currentServer.url)]
      : src.embedUrls;

    onToast(`Saving ${epLabel} (${audioLang} · ${quality}) privately in App...`);
    try {
      await startOfflineDownload({
        key: epKey,
        animeId,
        title: summary?.en || stream?.title || "Anime",
        epLabel,
        poster: summary?.poster || "",
        quality,
        dub: audioLang,
        directUrls: src.directUrls,
        embedUrls: embedList,
        fallbackUrls: src.fallbackUrls,
        useCaptured: true,
      });
      setTimeout(onRefreshVault, 1000);
    } catch (e) {
      onToast(e instanceof Error ? e.message : "Could not save offline");
    }
  };

  return (
    <div className="watch-screen">
      {!isFullscreen ? (
        <div className="detail-topbar">
          <button
            type="button"
            className="icon-btn"
            onClick={onBack}
            aria-label="Go back"
          >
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
      ) : null}

      <div className={`player-shell${isFullscreen ? " is-fullscreen" : ""}`}>
        {loading ? (
          <div className="player-placeholder">
            Finding best live {audioLang} stream...
          </div>
        ) : !iframeSrc ? (
          <div className="player-placeholder">
            <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "center" }}>
              <span>Live stream server unavailable for this obscure title.</span>
              <button
                type="button"
                className="mini-btn primary"
                onClick={() => void handleSaveCurrentEpisode()}
              >
                Download Privately Inside App
              </button>
            </div>
          </div>
        ) : (
          <>
            <iframe
              key={`${animeId}-${epIndex}-${serverIndex}-${quality}-${reloadNonce}`}
              src={iframeSrc}
              title={`${summary?.en || "Anime"} ${currentEp?.label || ""}`}
              className="player-iframe"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              referrerPolicy={isYouTube ? "strict-origin-when-cross-origin" : "origin"}
            />
            {isFullscreen ? (
              <button
                type="button"
                className="fs-exit-fab"
                onClick={() => void toggleFullscreen()}
                aria-label="Exit Fullscreen"
              >
                <ExitFullscreenIcon size={16} />
                <span>Exit Fullscreen</span>
              </button>
            ) : null}
          </>
        )}
      </div>

      {!isFullscreen ? (
        <div className="watch-controls-wrap">
          <div className="watch-ep-bar">
            <div>
              <div className="watch-now-playing">
                {currentEp
                  ? currentEp.label || `Episode ${currentEp.number}`
                  : "Watch Online"}
              </div>
              <div className="watch-now-sub">
                {audioLang} · {quality} · {currentServer?.name || "HD Server"}
              </div>
            </div>
            <div className="watch-nav-btns">
              <button
                type="button"
                className="mini-btn fs-btn"
                onClick={() => void toggleFullscreen()}
              >
                <FullscreenIcon size={14} /> Fullscreen
              </button>
              <button
                type="button"
                className="mini-btn"
                disabled={epIndex <= 0}
                onClick={() => {
                  const nextIdx = Math.max(0, epIndex - 1);
                  setEpIndex(nextIdx);
                  setServerIndex(
                    pickBestServerIndexForLang(episodes[nextIdx]?.servers || [], audioLang)
                  );
                }}
              >
                Prev
              </button>
              <button
                type="button"
                className="mini-btn primary"
                disabled={epIndex >= episodes.length - 1}
                onClick={() => {
                  const nextIdx = Math.min(episodes.length - 1, epIndex + 1);
                  setEpIndex(nextIdx);
                  setServerIndex(
                    pickBestServerIndexForLang(episodes[nextIdx]?.servers || [], audioLang)
                  );
                }}
              >
                Next
              </button>
            </div>
          </div>

          {/* All-Language Audio Selector */}
          <div className="control-block">
            <div className="control-label-row">
              <span className="control-label">
                <GlobeIcon size={13} /> Audio Language ({audioLang})
              </span>
            </div>
            <div className="chip-scroll tight">
              {AUDIO_LANGUAGES.map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className={`filter-pill sm${audioLang === l.id ? " active" : ""}`}
                  onClick={() => handleLanguageChange(l.id)}
                >
                  {l.label} ({l.native})
                </button>
              ))}
            </div>
          </div>

          {/* 1-Click Private In-App Download Button */}
          <button
            type="button"
            className={`btn-netflix-dl compact${epSaved ? " saved" : ""}`}
            onClick={() => void handleSaveCurrentEpisode()}
          >
            {epSaved ? (
              <>
                <CheckIcon size={17} />
                <span>Saved Privately in App · Play Offline</span>
              </>
            ) : isDownloading ? (
              <span>
                {epProg.status === "preparing"
                  ? "Connecting to Live Stream..."
                  : `Saving Offline ${epProg.percent}% (${epProg.downloadedMb} MB)`}
              </span>
            ) : (
              <>
                <DownloadIcon size={17} />
                <span>Save Episode Offline ({audioLang} · {quality})</span>
              </>
            )}
          </button>

          {servers.length > 0 ? (
            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label">Streaming Servers</span>
                <div className="watch-mini-actions">
                  {iframeSrc ? (
                    <button
                      type="button"
                      className="reload-btn"
                      onClick={() => void openExternalUrl(iframeSrc)}
                    >
                      External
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
              <div className="chip-scroll tight">
                {servers.map((srv, idx) => (
                  <button
                    key={`${srv.name}-${idx}`}
                    type="button"
                    className={`filter-pill sm${serverIndex === idx ? " active" : ""}`}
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

          <div className="control-block">
            <div className="control-label">Video Quality</div>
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

          <button
            type="button"
            className="btn-outline-full"
            onClick={() => onOpenDetail(animeId)}
          >
            Title Details &amp; Episodes
          </button>

          {seasons.length > 1 ? (
            <div className="control-block">
              <div className="control-label">Seasons</div>
              <div className="chip-scroll tight">
                <button
                  type="button"
                  className={`filter-pill sm${
                    selectedSeason === "All" ? " active" : ""
                  }`}
                  onClick={() => setSelectedSeason("All")}
                >
                  All Seasons ({episodes.length})
                </button>
                {seasons.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`filter-pill sm${
                      selectedSeason === s ? " active" : ""
                    }`}
                    onClick={() => setSelectedSeason(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {episodes.length > 0 ? (
            <div className="control-block">
              <div className="control-label-row">
                <span className="control-label">
                  Episodes ({visibleEpisodes.length})
                </span>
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
                      setServerIndex(
                        pickBestServerIndexForLang(ep.servers || [], audioLang)
                      );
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
                Tip: Tap Fullscreen above for wide landscape playback. Use the Audio menu inside the video player to switch Hindi / English / Japanese dubs.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
