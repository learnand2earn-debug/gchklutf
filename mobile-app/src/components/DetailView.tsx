import React, { useEffect, useMemo, useState } from "react";
import type { MobileAnimeDetail, MobileSummary } from "../types";
import { loadAnimeDetail } from "../lib/catalog";
import { openExternalUrl } from "../lib/nativeBridge";
import { SafePoster } from "./SafePoster";
import { AnimeCard } from "./AnimeCard";
import {
  BackIcon,
  BookmarkIcon,
  DownloadIcon,
  PlaySolidIcon,
  StarIcon,
} from "./Icons";

interface DetailViewProps {
  animeId: number;
  summary?: MobileSummary;
  allSummaries: MobileSummary[];
  inWatchlist: boolean;
  onToggleWatchlist: (id: number) => void;
  onBack: () => void;
  onOpenWatch: (id: number) => void;
  onSelectAnime: (id: number) => void;
  onSelectGenre: (genre: string) => void;
}

const QUALITY_FILTERS = ["All", "360p", "480p", "720p", "1080p"] as const;

export function DetailView({
  animeId,
  summary,
  allSummaries,
  inWatchlist,
  onToggleWatchlist,
  onBack,
  onOpenWatch,
  onSelectAnime,
  onSelectGenre,
}: DetailViewProps) {
  const [detail, setDetail] = useState<MobileAnimeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandSynopsis, setExpandSynopsis] = useState(false);
  const [selectedDub, setSelectedDub] = useState("All");
  const [selectedQuality, setSelectedQuality] = useState<string>("All");
  const [packQuery, setPackQuery] = useState("");
  const [packLimit, setPackLimit] = useState(30);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setSelectedDub("All");
    setSelectedQuality("All");
    setPackQuery("");
    setPackLimit(30);
    setExpandSynopsis(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });

    loadAnimeDetail(animeId).then((res) => {
      if (!alive) return;
      setDetail(res);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [animeId]);

  const title = detail?.en || summary?.en || detail?.nt || summary?.nt || "Loading...";
  const poster = detail?.poster || summary?.poster || "";
  const typeLabel =
    (detail?.type || summary?.type) === "MOVIE"
      ? "Movie"
      : (detail?.type || summary?.type) === "Cartoon"
      ? "Cartoon"
      : "Hindi Dubbed Anime";

  const nonEmptyPacks = useMemo(() => {
    return (detail?.downloads || [])
      .map((p) => ({
        label: p.label || "Download Pack",
        dub: p.dub || "Official Hindi Dub",
        links: (p.links || []).filter((l) => Boolean(l && l.url)),
      }))
      .filter((p) => p.links.length > 0);
  }, [detail]);

  const dubTabs = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of nonEmptyPacks) {
      map.set(p.dub, (map.get(p.dub) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [nonEmptyPacks]);

  const filteredPacks = useMemo(() => {
    const q = packQuery.trim().toLowerCase();
    const qual = selectedQuality === "All" ? "" : selectedQuality.toLowerCase();
    return nonEmptyPacks.filter((p) => {
      if (selectedDub !== "All" && p.dub !== selectedDub) return false;
      if (qual) {
        const hit =
          p.label.toLowerCase().includes(qual) ||
          p.links.some((l) => (l.text || "").toLowerCase().includes(qual));
        if (!hit) return false;
      }
      if (!q) return true;
      return (
        p.label.toLowerCase().includes(q) ||
        p.dub.toLowerCase().includes(q) ||
        p.links.some((l) => (l.text || "").toLowerCase().includes(q))
      );
    });
  }, [nonEmptyPacks, selectedDub, selectedQuality, packQuery]);

  const related = useMemo(() => {
    const baseGenres = new Set((detail?.genres || summary?.genres || []).slice(0, 3));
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

  const handleLinkClick = (url: string, internal?: boolean) => {
    if (internal || url.startsWith("/anime/")) {
      const m = /\/anime\/(\d+)/.exec(url);
      if (m) {
        onSelectAnime(parseInt(m[1], 10));
        return;
      }
    }
    void openExternalUrl(url);
  };

  return (
    <div className="detail-screen">
      <div className="detail-topbar">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Go back">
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
            <SafePoster src={poster} alt={title} className="detail-poster" loading="eager" />
          </div>
          <div className="detail-meta-col">
            <span className="detail-type-chip">{typeLabel}</span>
            <h1 className="detail-title">{title}</h1>
            <div className="detail-pills">
              {(detail?.score || summary?.score || 0) > 0 ? (
                <span className="pill-gold">
                  <StarIcon size={12} /> {(detail?.score || summary?.score || 0).toFixed(1)}
                </span>
              ) : null}
              <span className="pill-muted">{detail?.status || summary?.status}</span>
              {detail?.premiered || summary?.premiered ? (
                <span className="pill-muted">{detail?.premiered || summary?.premiered}</span>
              ) : null}
              {detail?.eps ? <span className="pill-muted">{detail.eps} Eps</span> : null}
            </div>
          </div>
        </div>
      </div>

      <div className="detail-body">
        <div className="detail-cta-row">
          {(detail?.watch || summary?.watch) ? (
            <button
              type="button"
              className="btn-watch-live"
              onClick={() => onOpenWatch(animeId)}
            >
              <PlaySolidIcon size={18} />
              <span>Watch Live (360p–1080p)</span>
            </button>
          ) : null}
          <button
            type="button"
            className={`btn-secondary-cta${inWatchlist ? " saved" : ""}`}
            onClick={() => onToggleWatchlist(animeId)}
          >
            <BookmarkIcon size={18} filled={inWatchlist} />
            <span>{inWatchlist ? "In Watchlist" : "Add to Watchlist"}</span>
          </button>
        </div>

        {(detail?.genres || summary?.genres || []).length > 0 ? (
          <div className="chip-scroll">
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
          <div className="loading-box">Loading full details &amp; episodes...</div>
        ) : (
          <>
            {detail?.synopsis ? (
              <section className="detail-section">
                <h2 className="section-heading">Synopsis</h2>
                <p className={`synopsis-text${expandSynopsis ? " expanded" : ""}`}>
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

            {nonEmptyPacks.length > 0 ? (
              <section className="detail-section">
                <div className="section-row">
                  <h2 className="section-heading">
                    Downloads &amp; Dubs ({detail?.dlCount || 0})
                  </h2>
                </div>

                {dubTabs.length > 1 ? (
                  <div className="chip-scroll">
                    <button
                      type="button"
                      className={`filter-pill${selectedDub === "All" ? " active" : ""}`}
                      onClick={() => setSelectedDub("All")}
                    >
                      All Dubs ({nonEmptyPacks.length})
                    </button>
                    {dubTabs.map(([dubName, cnt]) => (
                      <button
                        key={dubName}
                        type="button"
                        className={`filter-pill${selectedDub === dubName ? " active" : ""}`}
                        onClick={() => setSelectedDub(dubName)}
                      >
                        {dubName} ({cnt})
                      </button>
                    ))}
                  </div>
                ) : null}

                <div className="qual-filter-row">
                  {QUALITY_FILTERS.map((q) => (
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

                {nonEmptyPacks.length > 4 ? (
                  <input
                    id="pack-search-input"
                    name="packSearch"
                    type="search"
                    aria-label="Filter download packs"
                    className="pack-search-input"
                    placeholder="Filter season, episode, or dub..."
                    value={packQuery}
                    onChange={(e) => {
                      setPackQuery(e.target.value);
                      setPackLimit(30);
                    }}
                  />
                ) : null}

                <div className="packs-list">
                  {filteredPacks.slice(0, packLimit).map((pack, idx) => (
                    <div key={`${pack.label}-${idx}`} className="dl-pack-card">
                      <div className="dl-pack-head">
                        <span className="dl-pack-title">{pack.label}</span>
                        <span className="dl-dub-badge">{pack.dub}</span>
                      </div>
                      <div className="dl-links-grid">
                        {pack.links.map((lk, lIdx) => (
                          <button
                            key={`${lk.url}-${lIdx}`}
                            type="button"
                            className="dl-link-btn"
                            onClick={() => handleLinkClick(lk.url, lk.internal)}
                          >
                            <DownloadIcon size={14} />
                            <span>{lk.text || `Download ${lIdx + 1}`}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {filteredPacks.length > packLimit ? (
                    <button
                      type="button"
                      className="btn-load-more"
                      onClick={() => setPackLimit((n) => n + 40)}
                    >
                      Load More Packs ({filteredPacks.length - packLimit} remaining)
                    </button>
                  ) : null}
                  {filteredPacks.length === 0 ? (
                    <div className="empty-inline">
                      No download links match this quality/dub filter.
                    </div>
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
                  {detail.dubs && detail.dubs.length > 0 ? (
                    <div className="info-cell info-cell-wide">
                      <span>Audio / Dubs</span>
                      <strong>{detail.dubs.join(" · ")}</strong>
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
                <AnimeCard key={r.id} item={r} onSelect={onSelectAnime} compact />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
