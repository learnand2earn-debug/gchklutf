import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllStreamIds,
  getAnimeById,
  getStreamById,
} from "@/lib/server-catalog";
import { getRecommendedSummaries } from "@/lib/catalog";
import { WatchPlayerClient } from "@/components/WatchPlayerClient";
import { ShareButtons } from "@/components/ShareButtons";
import { AnimeCard } from "@/components/AnimeCard";
import { SafeImage } from "@/components/SafeImage";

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
    return { title: "Stream Not Found" };
  }
  const displayTitle = stream.title || anime.en || anime.nt;
  return {
    title: `Watch ${displayTitle} Online in Hindi`,
    description: `Watch ${displayTitle} (${stream.episodes.length} episodes) online in Hindi dubbed HD on NiniAnimeNox.`,
  };
}

export default async function WatchPage({ params }: WatchPageProps) {
  const { id } = await params;
  const numericId = parseInt(id, 10);
  const anime = Number.isFinite(numericId) ? getAnimeById(numericId) : undefined;
  const stream = Number.isFinite(numericId) ? getStreamById(numericId) : undefined;

  if (!anime || !stream || !stream.episodes.length) {
    notFound();
  }

  const recommended = getRecommendedSummaries(anime, 6);

  return (
    <main className="container watch-page-body">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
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
          <SafeImage src={anime.poster} alt={anime.nt} />
        </Link>
        <div className="watch-info-body">
          <h2>
            <Link href={`/anime/${anime.id}`}>{anime.nt}</Link>
          </h2>
          <div className="watch-info-meta">
            {anime.status ? <span className="sp-pill">{anime.status}</span> : null}
            {anime.type ? <span className="sp-pill">{anime.type}</span> : null}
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
                All Live Streams{" "}
                <span className="mater-icons">arrow_forward</span>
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
