import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  getAllStreamIds,
  getAnimeById,
  getRedirectTargetId,
  getStreamById,
} from "@/lib/server-catalog";
import { getRecommendedSummaries } from "@/lib/catalog";
import {
  absUrl,
  buildBreadcrumbJsonLd,
  buildWatchJsonLd,
  cleanMetaText,
  getCategoryHref,
  getCategoryLabel,
} from "@/lib/seo";
import { WatchPlayerClient } from "@/components/WatchPlayerClient";
import { ShareButtons } from "@/components/ShareButtons";
import { AnimeCard } from "@/components/AnimeCard";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";

interface WatchPageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return getAllStreamIds().map((id) => ({
    id: String(id),
  }));
}

export async function generateMetadata({
  params,
}: WatchPageProps): Promise<Metadata> {
  const { id } = await params;
  const numericId = parseInt(id, 10);
  const anime = Number.isFinite(numericId) ? getAnimeById(numericId) : undefined;
  const stream = Number.isFinite(numericId) ? getStreamById(numericId) : undefined;
  if (!anime || !stream) {
    return { title: "Stream Not Found", robots: { index: false, follow: false } };
  }
  const displayTitle = stream.title || anime.en || anime.nt;
  const title = `Watch ${displayTitle} Online Free in Hindi Dubbed HD`;
  const description = cleanMetaText(
    `Watch ${displayTitle} (${stream.episodes.length} episodes) online free in Hindi dubbed HD with multi-server streaming on NiniAnimeNox.`,
    160
  );
  const posterUrl = absUrl(anime.poster);

  return {
    title,
    description,
    keywords: [
      `watch ${displayTitle} online Hindi dubbed`,
      `${displayTitle} Hindi dubbed episodes`,
      `${displayTitle} HD stream`,
      "Hindi dubbed anime online",
      "NiniAnimeNox",
    ],
    alternates: {
      canonical: `/watch/${anime.id}`,
    },
    openGraph: {
      type: "video.other",
      title,
      description,
      url: absUrl(`/watch/${anime.id}`),
      images: [{ url: posterUrl, alt: displayTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [posterUrl],
    },
  };
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { id } = await params;
  const numericId = parseInt(id, 10);
  const anime = Number.isFinite(numericId) ? getAnimeById(numericId) : undefined;
  const stream = Number.isFinite(numericId) ? getStreamById(numericId) : undefined;

  if ((!anime || !stream) && Number.isFinite(numericId)) {
    const targetId = getRedirectTargetId(numericId);
    if (targetId && getStreamById(targetId)) {
      redirect(`/watch/${targetId}`);
    }
    if (targetId) {
      redirect(`/anime/${targetId}`);
    }
  }

  if (!anime || !stream || !stream.episodes.length) {
    notFound();
  }

  const recommended = getRecommendedSummaries(anime, 6);
  const catLabel = getCategoryLabel(anime.type);
  const catHref = getCategoryHref(anime.type);

  const jsonLd = [
    buildWatchJsonLd(anime, stream),
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: catLabel, url: catHref },
      { name: anime.en || anime.nt, url: `/anime/${anime.id}` },
      { name: "Watch Online", url: `/watch/${anime.id}` },
    ]),
  ];

  return (
    <main className="container watch-page-body" id="main-content">
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>
            <Link href={catHref}>{catLabel}</Link>
          </li>
          <li>
            <Link href={`/anime/${anime.id}`}>{anime.en || anime.nt}</Link>
          </li>
          <li>Watch Online</li>
        </ol>
      </nav>

      <WatchPlayerClient
        animeId={anime.id}
        animeTitle={anime.en || anime.nt}
        dlCount={anime.dlCount || 0}
        stream={stream}
      />

      <section className="watch-info-strip">
        <Link className="watch-info-poster" href={`/anime/${anime.id}`}>
          <SafeImage
            src={anime.poster}
            alt={anime.nt}
            width={110}
            height={165}
            loading="lazy"
            decoding="async"
          />
        </Link>
        <div className="watch-info-body">
          <h2>
            <Link href={`/anime/${anime.id}`}>{anime.nt}</Link>
          </h2>
          <div className="watch-info-meta">
            {anime.status ? <span className="sp-pill">{anime.status}</span> : null}
            {anime.type ? <span className="sp-pill">{catLabel}</span> : null}
            {anime.dur ? <span className="sp-pill">{anime.dur}</span> : null}
            {anime.score ? (
              <span className="sp-pill pill-score">&#9733; {anime.score}</span>
            ) : null}
            <span className="sp-pill pill-live">
              <span className="live-dot" />
              {stream.episodes.length} Episodes Online
            </span>
          </div>
          {anime.synopsis ? (
            <p className="watch-info-syn clamp3">{anime.synopsis}</p>
          ) : null}
          <div className="watch-info-genres">
            {(anime.genres || []).map((g) => (
              <Link
                key={g}
                className="ov-chip"
                href={`/search?genre=${encodeURIComponent(g)}`}
              >
                {g}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="share-panel">
        <div>
          <span className="t1">Share {stream.title || anime.en || anime.nt}</span>
          <span className="t2">
            Watch Hindi dubbed episodes directly on NiniAnimeNox
          </span>
        </div>
        <ShareButtons
          title={`Watch ${stream.title || anime.nt} Online — NiniAnimeNox`}
        />
      </section>

      {recommended.length > 0 ? (
        <section className="sec-block">
          <div className="sec-head">
            <div className="sec-head-l">
              <span className="sec-bar" />
              <h2>Recommended Anime</h2>
            </div>
            <div className="sec-actions">
              <Link className="sec-link" href="/search?watch=1">
                All Live Streams <Icon name="arrow_forward" />
              </Link>
            </div>
          </div>
          <div className="anime-grid">
            {recommended.map((item) => (
              <AnimeCard key={item.id} anime={item} />
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
