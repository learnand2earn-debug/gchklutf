import React, { useEffect, useMemo, useState } from "react";
import type {
  DownloadProgressEvent,
  MobileAnimeDetail,
  MobileStream,
  MobileSummary,
  OfflineVaultItem,
} from "../types";
import { loadAnimeDetail, loadAnimeStream } from "../lib/catalog";
import {
  cancelOfflineDownload,
  formatBytes,
  playOfflineDownload,
  resolveBestDownloadSource,
  startOfflineDownload,
} from "../lib/offlineVault";
import { SafePoster } from "./SafePoster";
import { AnimeCard } from "./AnimeCard";
import {
  BackIcon,
  BookmarkIcon,
  CheckIcon,
  CloseIcon,
  DownloadIcon,
  LockIcon,
  PlaySolidIcon,
  StarIcon,
} from "./Icons";

interface DetailViewProps {
  animeId: number;
  summary?: MobileSummary;
  allSummaries: MobileSummary[];
  inWatchlist: boolean;
  downloadsByKey: Map<string, OfflineVaultItem>;
  activeProgress: Record<string, DownloadProgressEvent>;
  onToggleWatchlist: (id: number) => void;
  onBack: () => void;
  onOpenWatch: (id: number, epIndex?: number) => void;
  onSelectAnime: (id: number) => void;
  onSelectGenre: (genre: string) => void;
  onRefreshVault: () => void;
  onToast: (msg: string) => void;
}

const QUALITIES = ["360p", "480p", "720p", "1080p"] as const;

export function DetailView({
  animeId,
  summary,
  allSummaries,
  inWatchlist,
  downloadsByKey,
  activeProgress,
  onToggleWatchlist,
  onBack,
  onOpenWatch,
  onSelectAnime,
  onSelectGenre,
  onRefreshVault,
  onToast,
}: DetailViewProps) {
  const [detail, setDetail] = useState<MobileAnimeDetail | null>(null);
  const [stream, setStream] = useState<MobileStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandSynopsis, setExpandSynopsis] = useState(false);
  const [selectedQuality, setSelectedQuality] = useState<string>("720p");
  const [selectedDub, setSelectedDub] = useState<string>("All");
  const [selectedSeason, setSelectedSeason] = useState<string>("All");
  const [epLimit, setEpLimit] = useState(24);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setSelectedDub("All");
    setSelectedSeason("All");
    setEpLimit(24);
    setExpandSynopsis(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    Promise.all([loadAnimeDetail(animeId), loadAnimeStream(animeId)]).then(
      ([det, st]) => {
        if (!alive) return;
        setDetail(det);
        setStream(st);
        setLoading(false);
      }
    );
    return () => {
      alive = false;
    };
  }, [animeId]);

  const title =
    detail?.en || summary?.en || detail?.nt || summary?.nt || "Loading...";
  const poster = detail?.poster || summary?.poster || "";
  const typeLabel =
    (detail?.type || summary?.type) === "MOVIE"
      ? "Movie"
      : (detail?.type || summary?.type) === "Cartoon"
      ? "Cartoon"
      : "Hindi Dubbed Anime";

  const dubOptions = useMemo(() => {
    const set = new Set<string>();
    for (const d of detail?.dubs || summary?.dubs || []) {
      if (d) set.add(d);
    }
    for (const p of detail?.downloads || []) {
      if (p.dub) set.add(p.dub);
    }
    return [...set];
  }, [detail, summary]);

  const episodes = stream?.episodes || [];
  const seasons = useMemo(() => {
    const set = new Set<string>();
    for (const ep of episodes) {
      if (ep.season) set.add(ep.season);
    }
    return [...set];
  }, [episodes]);

  const visibleEpisodes = useMemo(() => {
    return episodes
      .map((ep, idx) => ({ ep, idx }))
      .filter(({ ep }) => selectedSeason === "All" || ep.season === selectedSeason);
  }, [episodes, selectedSeason]);

  const primaryKey = episodes.length > 1 ? `anime_${animeId}_ep_0` : `anime_${animeId}_full`;
  const primarySaved = downloadsByKey.get(primaryKey);
  const primaryProg = activeProgress[primaryKey];
  const isPrimaryDownloading =
    primaryProg &&
    (primaryProg.status === "preparing" || primaryProg.status === "downloading");

  const triggerOneClickDownload = async (epIndex = 0, epLabel = "Full Video") => {
    const key =
      episodes.length > 1 ? `anime_${animeId}_ep_${epIndex}` : `anime_${animeId}_full`;

    // If already downloaded -> play privately offline!
    if (downloadsByKey.has(key)) {
      const opened = await playOfflineDownload(key);
      if (!opened) {
        onToast("Saved privately inside App Downloads (plays natively on Android APK)");
      }
      return;
    }

    // If currently downloading -> cancel
    const curProg = activeProgress[key];
    if (
      curProg &&
      (curProg.status === "preparing" || curProg.status === "downloading")
    ) {
      await cancelOfflineDownload(key);
      onToast("Download cancelled");
      return;
    }

    const src = resolveBestDownloadSource({
      detail,
      stream,
      epIndex,
      quality: selectedQuality,
      dub: selectedDub,
    });

    if (!src.directUrl && !src.embedUrl && !src.fallbackUrl) {
      onToast("Download source not available for this title yet");
      return;
    }

    onToast(`Downloading ${epLabel} (${selectedQuality}) privately into App...`);
    try {
      const res = await startOfflineDownload({
        key,
        animeId,
        title,
        epLabel,
        poster,
        quality: selectedQuality,
        dub: selectedDub === "All" ? dubOptions[0] || "Official Hindi Dub" : selectedDub,
        directUrl: src.directUrl,
        embedUrl: src.embedUrl,
        fallbackUrl: src.fallbackUrl,
      });
      if (res?.cancelled) {
        onToast("Download cancelled");
      } else {
        setTimeout(onRefreshVault, 1000);
      }
    } catch (e) {
      onToast(
        e instanceof Error ? e.message : "Could not start download. Try again."
      );
    }
  };

  const related = useMemo(() => {
    const baseGenres = new Set(
      (detail?.genres || summary?.genres || []).slice(0, 3)
    );
    const baseType = detail?.type || summary?.type;
    const scored: { item: MobileSummary; score: number }[] = [];
    for (const s of allSummaries) {
      if (s.id === animeId) continue;
      let sc = s.type === baseType ? 2 : 0;
      for (const g of s.genres) {
        if (baseGenres.has(g)) sc += 3;
      }
      if (sc > 2) scored.push({ item: s, score: sc + (s.watch ? 1 : 0) });
    }
    scored.sort((a, b) => b.score - a.score || b.item.viewsN - a.item.viewsN);
    return scored.slice(0, 12).map((x) => x.item);
  }, [animeId, detail, summary, allSummaries]);

  return (
    <div className="detail-screen">
      <div className="detail-topbar">
        <button
          type="button"
          className="icon-btn"
          onClick={onBack}
          aria-label="Go back"
        >
          <BackIcon />
        </button>
        <span className="detail-topbar-title">{title}</span>
        <button
          type="button"
          className={`icon-btn${inWatchlist ? " active-gold" : ""}`}
          onClick={() => onToggleWatchlist(animeId)}
          aria-label="Toggle Watchlist"
        >
          <BookmarkIcon filled={inWatchlist} />
        </button>
      </div>

      <div className="detail-hero">
        <div
          className="detail-hero-backdrop"
          style={{ backgroundImage: poster ? `url("${poster}")` : undefined }}
        />
        <div className="detail-hero-content">
          <div className="detail-poster-wrap">
            <SafePoster
              src={poster}
              alt={title}
              className="detail-poster"
              loading="eager"
            />
          </div>
          <div className="detail-meta-col">
            <span className="detail-type-chip">{typeLabel}</span>
            <h1 className="detail-title">{title}</h1>
            <div className="detail-pills">
              {(detail?.score || summary?.score || 0) > 0 ? (
                <span className="pill-gold">
                  <StarIcon size={12} />{" "}
                  {(detail?.score || summary?.score || 0).toFixed(1)}
                </span>
              ) : null}
              <span className="pill-muted">
                {detail?.status || summary?.status}
              </span>
              {detail?.premiered || summary?.premiered ? (
                <span className="pill-muted">
                  {detail?.premiered || summary?.premiered}
                </span>
              ) : null}
              {episodes.length > 0 ? (
                <span className="pill-muted">{episodes.length} Eps</span>
              ) : detail?.eps ? (
                <span className="pill-muted">{detail.eps} Eps</span>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-body">
        {/* Netflix-Style Primary Action Buttons: Play + 1-Click Private Download + Save */}
        <div className="detail-cta-row">
          {detail?.watch || summary?.watch ? (
            <button
              type="button"
              className="btn-watch-live"
              onClick={() => onOpenWatch(animeId, 0)}
            >
              <PlaySolidIcon size={18} />
              <span>Play Live (HD)</span>
            </button>
          ) : null}

          <button
            type="button"
            className={`btn-netflix-dl${primarySaved ? " saved" : ""}${
              isPrimaryDownloading ? " downloading" : ""
            }`}
            onClick={() =>
              void triggerOneClickDownload(
                0,
                episodes.length > 1
                  ? episodes[0]?.label || "Episode 1"
                  : "Full Video"
              )
            }
          >
            {primarySaved ? (
              <>
                <CheckIcon size={18} />
                <span>
                  Downloaded ({formatBytes(primarySaved.sizeBytes)}) · Play Offline
                </span>
              </>
            ) : isPrimaryDownloading ? (
              <>
                <CloseIcon size={16} />
                <span>
                  {primaryProg.status === "preparing"
                    ? "Preparing Private Download..."
                    : `Downloading ${primaryProg.percent}% (${primaryProg.downloadedMb} MB) · Tap to Cancel`}
                </span>
              </>
            ) : (
              <>
                <DownloadIcon size={18} />
                <span>
                  {episodes.length > 1
                    ? `Download Episode 1 (${selectedQuality})`
                    : `Download (${selectedQuality})`}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            className={`btn-secondary-cta${inWatchlist ? " saved" : ""}`}
            onClick={() => onToggleWatchlist(animeId)}
          >
            <BookmarkIcon size={18} filled={inWatchlist} />
            <span>{inWatchlist ? "Saved in Watchlist" : "Save to Watchlist"}</span>
          </button>
        </div>

        {/* Clean Quality & Audio Picker + Private App Vault Notice */}
        <div className="vault-controls-card">
          <div className="vault-privacy-line">
            <LockIcon size={14} />
            <span>
              Downloads save privately inside NiniAnimeNox only — never in Phone Gallery
            </span>
          </div>

          <div className="vault-picker-row">
            <span className="vault-picker-lbl">Quality:</span>
            <div className="qual-filter-row tight">
              {QUALITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`qual-chip${selectedQuality === q ? " active" : ""}`}
                  onClick={() => setSelectedQuality(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {dubOptions.length > 1 ? (
            <div className="vault-picker-row">
              <span className="vault-picker-lbl">Audio:</span>
              <div className="chip-scroll tight">
                <button
                  type="button"
                  className={`filter-pill sm${selectedDub === "All" ? " active" : ""}`}
                  onClick={() => setSelectedDub("All")}
                >
                  Auto Best Dub
                </button>
                {dubOptions.map((dubName) => (
                  <button
                    key={dubName}
                    type="button"
                    className={`filter-pill sm${
                      selectedDub === dubName ? " active" : ""
                    }`}
                    onClick={() => setSelectedDub(dubName)}
                  >
                    {dubName}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {(detail?.genres || summary?.genres || []).length > 0 ? (
          <div className="chip-scroll" style={{ marginTop: 12 }}>
            {(detail?.genres || summary?.genres || []).map((g) => (
              <button
                key={g}
                type="button"
                className="genre-chip"
                onClick={() => onSelectGenre(g)}
              >
                {g}
              </button>
            ))}
          </div>
        ) : null}

        {loading ? (
          <div className="loading-box">Loading episodes &amp; info...</div>
        ) : (
          <>
            {detail?.synopsis ? (
              <section className="detail-section">
                <h2 className="section-heading">Synopsis</h2>
                <p
                  className={`synopsis-text${expandSynopsis ? " expanded" : ""}`}
                >
                  {detail.synopsis}
                </p>
                {detail.synopsis.length > 220 ? (
                  <button
                    type="button"
                    className="link-more-btn"
                    onClick={() => setExpandSynopsis((v) => !v)}
                  >
                    {expandSynopsis ? "Show less" : "Read more"}
                  </button>
                ) : null}
              </section>
            ) : null}

            {/* Netflix-Style Episodes List with Per-Episode 1-Click Download Icon */}
            {episodes.length > 1 ? (
              <section className="detail-section">
                <div className="section-row">
                  <h2 className="section-heading">
                    Episodes ({visibleEpisodes.length})
                  </h2>
                </div>

                {seasons.length > 1 ? (
                  <div className="chip-scroll">
                    <button
                      type="button"
                      className={`filter-pill${
                        selectedSeason === "All" ? " active" : ""
                      }`}
                      onClick={() => {
                        setSelectedSeason("All");
                        setEpLimit(24);
                      }}
                    >
                      All Seasons
                    </button>
                    {seasons.map((s) => (
                      <button
                        key={s}
                        type="button"
                        className={`filter-pill${
                          selectedSeason === s ? " active" : ""
                        }`}
                        onClick={() => {
                          setSelectedSeason(s);
                          setEpLimit(24);
                        }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="nf-episodes-list">
                  {visibleEpisodes.slice(0, epLimit).map(({ ep, idx }) => {
                    const epKey = `anime_${animeId}_ep_${idx}`;
                    const saved = downloadsByKey.get(epKey);
                    const prog = activeProgress[epKey];
                    const busy =
                      prog &&
                      (prog.status === "preparing" ||
                        prog.status === "downloading");
                    const epLabel = ep.label || `Episode ${ep.number}`;

                    return (
                      <div key={`${ep.key}-${idx}`} className="nf-ep-row">
                        <button
                          type="button"
                          className="nf-ep-play-area"
                          onClick={() => onOpenWatch(animeId, idx)}
                        >
                          <div className="nf-ep-thumb">
                            <SafePoster
                              src={poster}
                              alt={epLabel}
                              className="m-poster-img"
                            />
                            <span className="nf-ep-play-dot">
                              <PlaySolidIcon size={14} />
                            </span>
                          </div>
                          <div className="nf-ep-text">
                            <strong>{epLabel}</strong>
                            <span>
                              {ep.season ? `${ep.season} · ` : ""}
                              {saved
                                ? `Saved offline (${formatBytes(saved.sizeBytes)})`
                                : `${selectedQuality} HD · Tap to Watch`}
                            </span>
                          </div>
                        </button>

                        <button
                          type="button"
                          className={`nf-ep-dl-btn${saved ? " done" : ""}${
                            busy ? " busy" : ""
                          }`}
                          aria-label={
                            saved
                              ? `Play ${epLabel} offline`
                              : `Download ${epLabel}`
                          }
                          onClick={() =>
                            void triggerOneClickDownload(idx, epLabel)
                          }
                        >
                          {saved ? (
                            <CheckIcon size={18} />
                          ) : busy ? (
                            <span className="nf-pct">{prog.percent}%</span>
                          ) : (
                            <DownloadIcon size={18} />
                          )}
                        </button>
                      </div>
                    );
                  })}

                  {visibleEpisodes.length > epLimit ? (
                    <button
                      type="button"
                      className="btn-load-more"
                      onClick={() => setEpLimit((n) => n + 30)}
                    >
                      Show More Episodes ({visibleEpisodes.length - epLimit} left)
                    </button>
                  ) : null}
                </div>
              </section>
            ) : null}

            {detail ? (
              <section className="detail-section">
                <h2 className="section-heading">Title Info</h2>
                <div className="info-grid">
                  <div className="info-cell">
                    <span>Category</span>
                    <strong>{typeLabel}</strong>
                  </div>
                  <div className="info-cell">
                    <span>Status</span>
                    <strong>{detail.status || "Completed"}</strong>
                  </div>
                  {detail.premiered || detail.aired ? (
                    <div className="info-cell">
                      <span>Released</span>
                      <strong>{detail.premiered || detail.aired}</strong>
                    </div>
                  ) : null}
                  {detail.dur ? (
                    <div className="info-cell">
                      <span>Duration</span>
                      <strong>{detail.dur}</strong>
                    </div>
                  ) : null}
                  {detail.rating ? (
                    <div className="info-cell">
                      <span>Rating</span>
                      <strong>{detail.rating}</strong>
                    </div>
                  ) : null}
                  {dubOptions.length > 0 ? (
                    <div className="info-cell info-cell-wide">
                      <span>Audio / Dubs</span>
                      <strong>{dubOptions.join(" · ")}</strong>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}
          </>
        )}

        {related.length > 0 ? (
          <section className="detail-section">
            <h2 className="section-heading">You May Also Like</h2>
            <div className="h-rail">
              {related.map((r) => (
                <AnimeCard
                  key={r.id}
                  item={r}
                  onSelect={onSelectAnime}
                  compact
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
