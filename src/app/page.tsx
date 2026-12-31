import Link from "next/link";
import {
  COLLECTIONS,
  LIVE_WATCH_COUNT,
  TOTAL_ANIME_COUNT,
  getLatestSummaries,
  getSafeLiveShowcase,
  getTrendingSummaries,
} from "@/lib/catalog";
import { getSpotlightAnimes } from "@/lib/server-catalog";
import { SpotlightHero } from "@/components/SpotlightHero";
import { TrendingRail } from "@/components/TrendingRail";
import { AnimeCard } from "@/components/AnimeCard";
import { SafeImage } from "@/components/SafeImage";
import { ShareButtons } from "@/components/ShareButtons";
import { ScheduleWidget } from "@/components/ScheduleWidget";

export default function HomePage() {
  const spotlight = getSpotlightAnimes();
  const trending = getTrendingSummaries();
  const latest = getLatestSummaries();
  const liveShowcase = getSafeLiveShowcase(6);

  return (
    <main className="container">
      <SpotlightHero slides={spotlight} />

      <nav className="quick-ribbon" aria-label="Quick filters">
        <Link className="q-chip q-primary" href="/search?watch=1">
          <span className="live-dot" />
          Live Watch Ready <span className="cnt">{LIVE_WATCH_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search">
          All Anime <span className="cnt">{TOTAL_ANIME_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search?status=Ongoing">
          Ongoing
        </Link>
        <Link className="q-chip" href="/search?status=Completed">
          Completed
        </Link>
        <Link className="q-chip" href="/search?status=Movie">
          Anime Movies
        </Link>
        <Link className="q-chip" href="/search?genre=Action">
          Action
        </Link>
        <Link className="q-chip" href="/search?genre=Fantasy">
          Fantasy
        </Link>
        <Link className="q-chip" href="/search?genre=Isekai">
          Isekai
        </Link>
        <Link className="q-chip" href="/search?genre=Romance">
          Romance
        </Link>
        <Link className="q-chip" href="/search?genre=Shounen">
          Shounen
        </Link>
        <Link className="q-chip" href="/search?genre=Adventure">
          Adventure
        </Link>
      </nav>

      <TrendingRail items={trending} />

      <section className="sec-block">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Latest Hindi Dubbed Releases</h2>
          </div>
          <div className="sec-actions">
            <Link className="sec-link" href="/search?orderby=date">
              View All <span className="mater-icons">arrow_forward</span>
            </Link>
          </div>
        </div>
        <div className="anime-grid" id="latest-grid">
          {latest.map((anime) => (
            <AnimeCard key={anime.id} anime={anime} />
          ))}
        </div>
      </section>

      <section className="sec-block">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Live Watch Online</h2>
            <span className="sec-sub">Direct streaming &amp; download packs</span>
          </div>
          <div className="sec-actions">
            <Link className="sec-link" href="/search?watch=1">
              All {LIVE_WATCH_COUNT} Live Streams{" "}
              <span className="mater-icons">arrow_forward</span>
            </Link>
          </div>
        </div>
        <div className="live-showcase" id="live-showcase">
          {liveShowcase.map((a) => (
            <div className="live-row" key={a.id}>
              <Link href={`/anime/${a.id}`}>
                <SafeImage loading="lazy" src={a.poster} alt={a.nt} />
              </Link>
              <div className="live-row-body">
                <Link className="live-row-title clamp2" href={`/anime/${a.id}`}>
                  {a.nt}
                </Link>
                <div className="live-row-meta">
                  {a.status}
                  {a.dur ? ` · ${a.dur}` : ""}
                  {a.views ? ` · ${a.views} views` : ""}
                </div>
                <div className="live-row-acts">
                  <Link className="mini-watch" href={a.watch}>
                    <span className="mater-icons">play_arrow</span>
                    Watch Live
                  </Link>
                  {a.dlCount > 0 ? (
                    <Link className="mini-dl" href={`/anime/${a.id}#downloads-panel`}>
                      {a.dlCount} Downloads
                    </Link>
                  ) : (
                    <Link className="mini-dl" href={`/anime/${a.id}`}>
                      Details
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="share-panel">
        <div>
          <span className="t1">Share NiniAnimeNox with friends</span>
          <span className="t2">
            Bookmark this hub for instant Hindi dubbed live streams and downloads
          </span>
        </div>
        <ShareButtons title="NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime" />
      </section>

      <section className="sec-block" id="schedule-section">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Upcoming Episode Schedule</h2>
          </div>
        </div>
        <ScheduleWidget schedule={COLLECTIONS.schedule} />
      </section>
    </main>
  );
}
