import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllAnimes, getAnimeById } from "@/lib/server-catalog";
import { getRecommendedSummaries, COLLECTIONS } from "@/lib/catalog";
import { SafeImage } from "@/components/SafeImage";
import { WatchlistToggleButton } from "@/components/WatchlistToggleButton";
import { SynopsisExpander } from "@/components/SynopsisExpander";
import { ShareButtons } from "@/components/ShareButtons";
import { DownloadsSection } from "@/components/DownloadsSection";
import { CharactersSection } from "@/components/CharactersSection";
import { CommentsSection } from "@/components/CommentsSection";

const OVERVIEW_PARAM: Record<string, string> = {
  Genre: "genre",
  Studio: "studio",
  Status: "status",
  Type: "type",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  // The catalog now contains tens of thousands of titles. Prerender the curated
  // library (original IDs <= 5634), every title with a playable stream, and the
  // curated collections; remaining detail pages are server-rendered on demand
  // (dynamicParams defaults to true).
  const curated = new Set<number>();
  for (const anime of getAllAnimes()) {
    if (anime.id <= 5634 || anime.watch) curated.add(anime.id);
  }
  for (const id of [
    ...(COLLECTIONS.spotlight || []),
    ...(COLLECTIONS.trending || []),
    ...(COLLECTIONS.latest || []),
  ]) {
    if (getAnimeById(id)) curated.add(id);
  }
  return [...curated].map((id) => ({ id: String(id) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const anime = getAnimeById(parseInt(id, 10));
  if (!anime) {
    return { title: "Anime Not Found" };
  }
  return {
    title: anime.nt,
    description: (anime.synopsis || "").replace(/\s+/g, " ").slice(0, 160),
  };
}

export default async function AnimeDetailPage({ params }: PageProps) {
  const { id } = await params;
  const numericId = parseInt(id, 10);
  const anime = Number.isFinite(numericId) ? getAnimeById(numericId) : undefined;

  if (!anime) {
    notFound();
  }

  const related = getRecommendedSummaries(anime, 6);

  return (
    <main className="container">
      <section className="detail-hero-wrap">
        <div className="detail-hero">
          <div className="hero-bg">
            <SafeImage id="d-bg" src={anime.poster} alt="" />
          </div>
          <div className="hero-flex">
            <div className="anime-image">
              <SafeImage id="d-poster" src={anime.poster} alt={anime.nt} />
            </div>

            <div className="hero-text">
              <h1 id="d-h1">{anime.nt}</h1>
              {anime.modified ? (
                <div className="updated-line" id="d-updated">
                  Updated {anime.modified}
                </div>
              ) : null}

              <ul className="anime-metadata" id="d-badges">
                {anime.rating ? (
                  <li className="m-rating">
                    <span>{anime.rating}</span>
                  </li>
                ) : null}
                {anime.status ? (
                  <li className="m-status">
                    <span>{anime.status}</span>
                  </li>
                ) : null}
                {anime.type ? (
                  <li>
                    <Link href={`/search?type=${encodeURIComponent(anime.type)}`}>
                      {anime.type}
                    </Link>
                  </li>
                ) : null}
                {anime.dur ? (
                  <li>
                    <span>{anime.dur}</span>
                  </li>
                ) : null}
                {anime.score ? (
                  <li className="m-rating">
                    <span>&#9733; {anime.score}</span>
                  </li>
                ) : null}
                {anime.views ? (
                  <li>
                    <span>{anime.views} views</span>
                  </li>
                ) : null}
              </ul>

              <div className="hero-actions" id="d-watch-box">
                {anime.watch ? (
                  <Link className="btn-primary" href={anime.watch}>
                    <span className="mater-icons">play_circle</span>
                    Watch Live Now
                  </Link>
                ) : null}
                {anime.downloads && anime.downloads.length > 0 ? (
                  <a
                    className={anime.watch ? "btn-secondary" : "btn-primary"}
                    href="#downloads-panel"
                  >
                    <span className="mater-icons">download</span>
                    Downloads ({anime.dlCount || 0})
                  </a>
                ) : null}
                <WatchlistToggleButton animeId={anime.id} />
              </div>

              <SynopsisExpander synopsis={anime.synopsis} />

              <div className="hero-share">
                <span className="t1">Share this anime</span>
                <div id="d-share">
                  <ShareButtons title={`${anime.nt} — NiniAnimeNox`} />
                </div>
              </div>
            </div>

            <div className="ov-box">
              <div className="ov-title">Anime Information</div>
              <ul className="ov-list" id="d-overview">
                {(anime.overview || []).map((row, idx) => {
                  const param = OVERVIEW_PARAM[row.label];
                  if (param && row.links && row.links.length > 0) {
                    const filteredLinks = row.links.filter((v) => v !== "Website");
                    return (
                      <li key={`${row.label}-${idx}`}>
                        <b>{row.label}:</b>{" "}
                        {row.label === "Genre"
                          ? filteredLinks.map((g) => (
                              <Link
                                key={g}
                                className="ov-chip"
                                href={`/search?genre=${encodeURIComponent(g)}`}
                              >
                                {g}
                              </Link>
                            ))
                          : filteredLinks.map((val, i) => (
                              <span key={val}>
                                {i > 0 ? ", " : ""}
                                <Link
                                  className="ov-link"
                                  href={`/search?${param}=${encodeURIComponent(val)}`}
                                >
                                  {val}
                                </Link>
                              </span>
                            ))}
                      </li>
                    );
                  }
                  return (
                    <li key={`${row.label}-${idx}`}>
                      <b>{row.label}:</b> {row.value}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="detail-main">
        <div>
          {anime.watch ? (
            <div className="stream-banner" id="d-stream-banner">
              <div>
                <h3>
                  <span className="live-dot" />
                  Live Stream Ready
                </h3>
                <p>
                  Watch this Hindi dubbed anime online immediately on our built-in
                  NiniAnimeNox player.
                </p>
              </div>
              <Link className="btn-primary" id="d-stream-go" href={anime.watch}>
                <span className="mater-icons">play_circle</span>
                Open Live Player
              </Link>
            </div>
          ) : null}

          <DownloadsSection
            downloads={anime.downloads || []}
            dlCount={anime.dlCount || 0}
          />

          {!anime.watch && (!anime.downloads || anime.downloads.length === 0) ? (
            <section className="panel-box" id="d-unavailable">
              <div className="sec-head" style={{ marginBottom: 10 }}>
                <div className="sec-head-l">
                  <span className="sec-bar" />
                  <h2>Watch &amp; Downloads</h2>
                </div>
              </div>
              <p style={{ margin: "0 0 14px", color: "var(--text-2)" }}>
                Live streams and verified download links are not currently
                available for this title. You can save it to your Watchlist or
                explore titles with ready streams below.
              </p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link className="btn-primary" href="/search?watch=1">
                  <span className="mater-icons">play_circle</span>
                  Browse Live Streams
                </Link>
                <Link className="btn-secondary" href="/search?available=1">
                  <span className="mater-icons">download</span>
                  Browse Available Titles
                </Link>
              </div>
            </section>
          ) : null}

          <CharactersSection chars={anime.chars || []} />

          <CommentsSection comments={anime.comments || []} />
        </div>

        <aside>
          <div className="nox-help-card">
            <div className="nox-help-top">
              <img src="/assets/img/nox-mascot.svg" alt="NiniAnimeNox Mascot" />
              <div>
                <h3>NiniAnimeNox Guide</h3>
                <span>Quick Watch &amp; Download Tips</span>
              </div>
            </div>
            <p>
              Live Watch streams aur verified quality download packs (720p /
              1080p) available titles par directly milte hain. Apne pasandida
              shows ko Watchlist mein save karein.
            </p>
            <div className="nox-help-btns">
              <Link className="btn-primary" href="/search?watch=1">
                <span className="mater-icons">play_circle</span>
                Browse Live Streams
              </Link>
              <Link className="btn-secondary" href="/#schedule-section">
                <span className="mater-icons">event</span>
                Episode Schedule
              </Link>
            </div>
          </div>

          <div className="panel-box" style={{ marginBottom: 0 }}>
            <div className="sec-head" style={{ marginBottom: 12 }}>
              <div className="sec-head-l">
                <span className="sec-bar" />
                <h2 style={{ fontSize: 17 }}>Recommended</h2>
              </div>
            </div>
            <div className="rel-list" id="d-related">
              {related.map((x) => (
                <Link key={x.id} className="rel-item" href={`/anime/${x.id}`}>
                  <SafeImage loading="lazy" src={x.poster} alt={x.nt} />
                  <div style={{ minWidth: 0 }}>
                    <div className="rt clamp2">{x.nt}</div>
                    <div className="rm">
                      {x.status}
                      {x.watch ? " · Live" : ""} · {x.dlCount || 0} DL
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
