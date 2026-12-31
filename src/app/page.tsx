import Link from "next/link";
import {
  ANIME_CATEGORY_COUNT,
  ANIME_SUMMARIES,
  CARTOON_CATEGORY_COUNT,
  COLLECTIONS,
  LIVE_WATCH_COUNT,
  MOVIES_CATEGORY_COUNT,
  TOTAL_ANIME_COUNT,
  getLatestSummaries,
  getSafeLiveShowcase,
  getTrendingSummaries,
} from "@/lib/catalog";
import { getSpotlightAnimes } from "@/lib/server-catalog";
import {
  buildFaqJsonLd,
  buildHomeItemListJsonLd,
  getHomeFaqs,
} from "@/lib/seo";
import { SpotlightHero } from "@/components/SpotlightHero";
import { TrendingRail } from "@/components/TrendingRail";
import { AnimeCard } from "@/components/AnimeCard";
import { SafeImage } from "@/components/SafeImage";
import { ShareButtons } from "@/components/ShareButtons";
import { ScheduleWidget } from "@/components/ScheduleWidget";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";

export default function HomePage() {
  const spotlight = getSpotlightAnimes();
  const trending = getTrendingSummaries();
  const trendingProps = trending.map((a) => ({
    id: a.id,
    nt: a.nt,
    poster: a.poster,
    status: a.status,
    watch: a.watch,
    dlCount: a.dlCount || 0,
  }));
  const latest = getLatestSummaries().slice(0, 12);
  const liveShowcase = getSafeLiveShowcase(6);
  const totalDownloads = ANIME_SUMMARIES.reduce(
    (sum, a) => sum + (a.dlCount || 0),
    0
  );
  const faqs = getHomeFaqs({
    total: TOTAL_ANIME_COUNT,
    anime: ANIME_CATEGORY_COUNT,
    movies: MOVIES_CATEGORY_COUNT,
    cartoon: CARTOON_CATEGORY_COUNT,
    streams: LIVE_WATCH_COUNT,
    downloads: totalDownloads,
  });

  return (
    <main className="container" id="main-content">
      <JsonLd
        data={[buildHomeItemListJsonLd(trending), buildFaqJsonLd(faqs)]}
      />

      <SpotlightHero slides={spotlight} />

      <section className="home-intro-bar" aria-label="Site overview">
        <h1>
          Watch Live &amp; Download Hindi Dubbed Anime, Movies &amp; Cartoons in HD
        </h1>
        <p>
          Explore {TOTAL_ANIME_COUNT.toLocaleString("en-US")} verified Hindi
          dubbed titles &mdash; {LIVE_WATCH_COUNT} built-in HD live streams and{" "}
          {totalDownloads.toLocaleString("en-US")}+ working 720p/1080p download
          links, updated automatically every 24 hours.
        </p>
      </section>

      <nav className="quick-ribbon" aria-label="Quick filters">
        <Link className="q-chip q-primary" href="/search?watch=1" prefetch={false}>
          <span className="live-dot" />
          Live Watch Ready <span className="cnt">{LIVE_WATCH_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search" prefetch={false}>
          All Titles <span className="cnt">{TOTAL_ANIME_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search?type=Hindi%20Dubbed%20Anime" prefetch={false}>
          Anime <span className="cnt">{ANIME_CATEGORY_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search?type=MOVIE" prefetch={false}>
          Movies <span className="cnt">{MOVIES_CATEGORY_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search?type=Cartoon" prefetch={false}>
          Cartoon <span className="cnt">{CARTOON_CATEGORY_COUNT}</span>
        </Link>
        <Link className="q-chip" href="/search?status=Ongoing" prefetch={false}>
          Ongoing
        </Link>
        <Link className="q-chip" href="/search?status=Completed" prefetch={false}>
          Completed
        </Link>
        <Link className="q-chip" href="/search?genre=Action" prefetch={false}>
          Action
        </Link>
        <Link className="q-chip" href="/search?genre=Fantasy" prefetch={false}>
          Fantasy
        </Link>
        <Link className="q-chip" href="/search?genre=Isekai" prefetch={false}>
          Isekai
        </Link>
        <Link className="q-chip" href="/search?genre=Romance" prefetch={false}>
          Romance
        </Link>
        <Link className="q-chip" href="/search?genre=Shounen" prefetch={false}>
          Shounen
        </Link>
        <Link className="q-chip" href="/search?genre=Adventure" prefetch={false}>
          Adventure
        </Link>
      </nav>

      <section className="sec-block" id="categories-section">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Browse Categories</h2>
            <span className="sec-sub">
              Movies, Anime &amp; Cartoons in Hindi Dubbed
            </span>
          </div>
        </div>
        <div className="cat-grid">
          <Link
            className="cat-card cat-anime"
            href="/search?type=Hindi%20Dubbed%20Anime"
          >
            <div className="cat-ico">
              <Icon name="live_tv" />
            </div>
            <div className="cat-body">
              <div className="cat-title">Anime</div>
              <div className="cat-desc">
                Hindi Dubbed Anime Series &amp; Seasons
              </div>
              <div className="cat-meta">
                <span className="cat-count">
                  {ANIME_CATEGORY_COUNT.toLocaleString("en-US")} Titles
                </span>
                <span className="cat-go">
                  Explore <Icon name="arrow_forward" />
                </span>
              </div>
            </div>
          </Link>

          <Link className="cat-card cat-movies" href="/search?type=MOVIE">
            <div className="cat-ico">
              <Icon name="movie" />
            </div>
            <div className="cat-body">
              <div className="cat-title">Movies</div>
              <div className="cat-desc">
                Full HD Anime &amp; Animated Feature Films
              </div>
              <div className="cat-meta">
                <span className="cat-count">
                  {MOVIES_CATEGORY_COUNT.toLocaleString("en-US")} Titles
                </span>
                <span className="cat-go">
                  Explore <Icon name="arrow_forward" />
                </span>
              </div>
            </div>
          </Link>

          <Link className="cat-card cat-cartoon" href="/search?type=Cartoon">
            <div className="cat-ico">
              <Icon name="tv" />
            </div>
            <div className="cat-body">
              <div className="cat-title">Cartoon</div>
              <div className="cat-desc">
                Classic &amp; International Hindi Dubbed Cartoons
              </div>
              <div className="cat-meta">
                <span className="cat-count">
                  {CARTOON_CATEGORY_COUNT.toLocaleString("en-US")} Titles
                </span>
                <span className="cat-go">
                  Explore <Icon name="arrow_forward" />
                </span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      <TrendingRail items={trendingProps} />

      <section className="sec-block cv-auto">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Latest Hindi Dubbed Releases</h2>
          </div>
          <div className="sec-actions">
            <Link className="sec-link" href="/search?orderby=date">
              View All <Icon name="arrow_forward" />
            </Link>
          </div>
        </div>
        <div className="anime-grid" id="latest-grid">
          {latest.map((anime) => (
            <AnimeCard key={anime.id} anime={anime} />
          ))}
        </div>
      </section>

      <section className="sec-block cv-auto">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Live Watch Online</h2>
            <span className="sec-sub">Direct streaming &amp; download packs</span>
          </div>
          <div className="sec-actions">
            <Link className="sec-link" href="/search?watch=1">
              All {LIVE_WATCH_COUNT} Live Streams <Icon name="arrow_forward" />
            </Link>
          </div>
        </div>
        <div className="live-showcase" id="live-showcase">
          {liveShowcase.map((a) => (
            <div className="live-row" key={a.id}>
              <Link href={`/anime/${a.id}`} prefetch={false}>
                {a.poster.startsWith("/") ? (
                  <img
                    loading="lazy"
                    decoding="async"
                    width={64}
                    height={90}
                    src={a.poster}
                    alt={a.nt}
                  />
                ) : (
                  <SafeImage
                    loading="lazy"
                    decoding="async"
                    width={64}
                    height={90}
                    src={a.poster}
                    alt={a.nt}
                  />
                )}
              </Link>
              <div className="live-row-body">
                <Link className="live-row-title clamp2" href={`/anime/${a.id}`} prefetch={false}>
                  {a.nt}
                </Link>
                <div className="live-row-meta">
                  {a.status}
                  {a.dur ? ` · ${a.dur}` : ""}
                  {a.views ? ` · ${a.views} views` : ""}
                </div>
                <div className="live-row-acts">
                  <Link className="mini-watch" href={a.watch} prefetch={false}>
                    <Icon name="play_arrow" />
                    Watch Live
                  </Link>
                  {a.dlCount > 0 ? (
                    <Link
                      className="mini-dl"
                      href={`/anime/${a.id}#downloads-panel`}
                      prefetch={false}
                    >
                      {a.dlCount} Downloads
                    </Link>
                  ) : (
                    <Link className="mini-dl" href={`/anime/${a.id}`} prefetch={false}>
                      Details
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="share-panel cv-auto">
        <div>
          <span className="t1">Share NiniAnimeNox with friends</span>
          <span className="t2">
            Bookmark this hub for instant Hindi dubbed live streams and downloads
          </span>
        </div>
        <ShareButtons title="NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime, Movies & Cartoons" />
      </section>

      <section className="sec-block cv-auto" id="schedule-section">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Upcoming Episode Schedule</h2>
          </div>
        </div>
        <ScheduleWidget schedule={COLLECTIONS.schedule} />
      </section>

      <section className="sec-block cv-auto" id="faq-section">
        <div className="sec-head">
          <div className="sec-head-l">
            <span className="sec-bar" />
            <h2>Frequently Asked Questions</h2>
            <span className="sec-sub">Quick answers about NiniAnimeNox</span>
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
    </main>
  );
}
