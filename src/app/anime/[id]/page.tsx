import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAllAnimes, getAnimeById, getRedirectTargetId } from "@/lib/server-catalog";
import { getRecommendedSummaries, COLLECTIONS } from "@/lib/catalog";
import {
  absUrl,
  buildAnimeFaqs,
  buildAnimeJsonLd,
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  cleanMetaText,
  getCategoryHref,
  getCategoryLabel,
} from "@/lib/seo";
import { SafeImage } from "@/components/SafeImage";
import { WatchlistToggleButton } from "@/components/WatchlistToggleButton";
import { SynopsisExpander } from "@/components/SynopsisExpander";
import { ShareButtons } from "@/components/ShareButtons";
import { DownloadsSection } from "@/components/DownloadsSection";
import { CharactersSection } from "@/components/CharactersSection";
import { CommentsSection } from "@/components/CommentsSection";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";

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
    return { title: "Anime Not Found", robots: { index: false, follow: false } };
  }
  const catLabel = getCategoryLabel(anime.type);
  const title = `${anime.nt} — Watch & Download HD`;
  const description = cleanMetaText(
    anime.synopsis ||
      `Watch ${anime.nt} online and download verified 720p/1080p Hindi dubbed ${catLabel} links on NiniAnimeNox.`,
    160
  );
  const posterUrl = absUrl(anime.poster);
  const keywords = [
    anime.en || anime.nt,
    `${anime.en || anime.nt} Hindi dubbed`,
    `watch ${anime.en || anime.nt} online`,
    `download ${anime.en || anime.nt} 720p 1080p`,
    ...(anime.genres || []).slice(0, 6),
    catLabel,
    "NiniAnimeNox",
  ];

  return {
    title,
    description,
    keywords,
    alternates: {
      canonical: `/anime/${anime.id}`,
    },
    openGraph: {
      type: anime.type === "MOVIE" ? "video.movie" : "video.tv_show",
      title,
      description,
      url: absUrl(`/anime/${anime.id}`),
      images: [{ url: posterUrl, alt: anime.nt }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [posterUrl],
    },
  };
}

export default async function AnimeDetailPage({ params }: PageProps) {
  const { id } = await params;
  const numericId = parseInt(id, 10);
  let anime = Number.isFinite(numericId) ? getAnimeById(numericId) : undefined;

  if (!anime && Number.isFinite(numericId)) {
    const targetId = getRedirectTargetId(numericId);
    if (targetId) redirect(`/anime/${targetId}`);
  }

  if (!anime) {
    notFound();
  }

  const related = getRecommendedSummaries(anime, 6);
  const catLabel = getCategoryLabel(anime.type);
  const catHref = getCategoryHref(anime.type);
  const faqs = buildAnimeFaqs(anime);

  const jsonLd = [
    buildAnimeJsonLd(anime),
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: catLabel, url: catHref },
      { name: anime.en || anime.nt, url: `/anime/${anime.id}` },
    ]),
    buildFaqJsonLd(faqs),
  ];

  return (
    <main className="container" id="main-content">
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="Breadcrumb" style={{ paddingTop: 18, marginBottom: 0 }}>
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href={catHref}>{catLabel}</Link>
          </li>
          <li>{anime.en || anime.nt}</li>
        </ol>
      </nav>

      <section className="detail-hero-wrap">
        <div className="detail-hero">
          <div className="hero-bg" aria-hidden="true">
            <SafeImage
              id="d-bg"
              src={anime.poster}
              alt=""
              width={480}
              height={720}
              decoding="async"
            />
          </div>
          <div className="hero-flex">
            <div className="anime-image">
              <SafeImage
                id="d-poster"
                src={anime.poster}
                alt={anime.nt}
                width={240}
                height={360}
                loading="eager"
                fetchPriority="high"
              />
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
                      {catLabel}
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
                    <Icon name="play_circle" />
                    Watch Live Now
                  </Link>
                ) : null}
                {anime.downloads && anime.downloads.length > 0 ? (
                  <a
                    className={anime.watch ? "btn-secondary" : "btn-primary"}
                    href="#downloads-panel"
                  >
                    <Icon name="download" />
                    Downloads ({anime.dlCount || 0})
                  </a>
                ) : null}
                <WatchlistToggleButton animeId={anime.id} />
              </div>

              <SynopsisExpander synopsis={anime.synopsis} />

              <div className="hero-share">
                <span className="t1">Share this title</span>
                <div id="d-share">
                  <ShareButtons title={`${anime.nt} — NiniAnimeNox`} />
                </div>
              </div>
            </div>

            <div className="ov-box">
              <div className="ov-title">Information</div>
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
                  Watch this Hindi dubbed title online immediately on our built-in
                  NiniAnimeNox player.
                </p>
              </div>
              <Link className="btn-primary" id="d-stream-go" href={anime.watch}>
                <Icon name="play_circle" />
                Open Live Player
              </Link>
            </div>
          ) : null}

          <DownloadsSection
            downloads={anime.downloads || []}
            dlCount={anime.dlCount || 0}
          />

          <CharactersSection chars={anime.chars || []} />

          <section className="panel-box" id="d-faq-panel">
            <div className="sec-head" style={{ marginBottom: 12 }}>
              <div className="sec-head-l">
                <span className="sec-bar" />
                <h2 style={{ fontSize: 18 }}>Quick Q&amp;A</h2>
              </div>
            </div>
            <div className="faq-list">
              {faqs.map((faq) => (
                <details className="faq-item" key={faq.question}>
                  <summary className="faq-q">
                    <span>{faq.question}</span>
                    <Icon name="expand_more" className="faq-chev" />
                  </summary>
                  <p className="faq-a">{faq.answer}</p>
                </details>
              ))}
            </div>
          </section>

          <CommentsSection comments={anime.comments || []} />
        </div>

        <aside>
          <div className="nox-help-card">
            <div className="nox-help-top">
              <img
                src="/assets/img/nox-mascot.svg"
                alt="NiniAnimeNox Mascot"
                width={64}
                height={64}
                loading="lazy"
                decoding="async"
              />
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
                <Icon name="play_circle" />
                Browse Live Streams
              </Link>
              <Link className="btn-secondary" href="/#schedule-section">
                <Icon name="event" />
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
                  <SafeImage
                    loading="lazy"
                    decoding="async"
                    width={48}
                    height={68}
                    src={x.poster}
                    alt={x.nt}
                  />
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
