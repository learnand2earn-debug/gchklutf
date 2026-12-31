"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useUI } from "@/context/WatchlistContext";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";

interface WatchlistCard {
  id: number;
  nt: string;
  poster: string;
  status: string;
  watch: string;
  dlCount: number;
}

interface SiteDrawersProps {
  totalCount: number;
  liveWatchCount: number;
  animeCount: number;
  moviesCount: number;
  cartoonCount: number;
  genres: string[];
}

export function SiteDrawers({
  totalCount,
  liveWatchCount,
  animeCount,
  moviesCount,
  cartoonCount,
  genres,
}: SiteDrawersProps) {
  const { watchlist, toggleWatchlist, navOpen, wlOpen, closeDrawers } = useUI();
  const [wlMap, setWlMap] = useState<Record<number, WatchlistCard>>({});
  const [wlLoading, setWlLoading] = useState(false);

  useEffect(() => {
    if (!wlOpen || watchlist.length === 0) return;
    const missing = watchlist.filter((id) => !wlMap[id]);
    if (missing.length === 0) return;

    const controller = new AbortController();
    setWlLoading(true);
    fetch(`/api/watchlist?ids=${missing.join(",")}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data: { items?: WatchlistCard[] }) => {
        if (!data.items?.length) return;
        setWlMap((prev) => {
          const next = { ...prev };
          for (const item of data.items || []) {
            next[item.id] = item;
          }
          return next;
        });
      })
      .catch(() => {
        // Ignore aborted or failed requests
      })
      .finally(() => {
        if (!controller.signal.aborted) setWlLoading(false);
      });

    return () => controller.abort();
  }, [wlOpen, watchlist, wlMap]);

  if (!navOpen && !wlOpen) return null;

  return (
    <>
      <div
        className="drawer-overlay open"
        id="drawer-overlay"
        onClick={closeDrawers}
      />

      {navOpen ? (
      <nav
        className="drawer open"
        id="drawer"
        aria-label="Browse menu"
      >
        <div className="drawer-head">
          <h3>Browse NiniAnimeNox</h3>
          <button
            className="drawer-close"
            type="button"
            aria-label="Close"
            onClick={closeDrawers}
          >
            <Icon name="close" />
          </button>
        </div>

        <ul className="drawer-nav">
          <li>
            <Link href="/" onClick={closeDrawers}>
              <span>Home</span>
            </Link>
          </li>
          <li>
            <Link href="/search?watch=1" onClick={closeDrawers}>
              <span>Live Watch Online</span>
              <span className="badge-mini">{liveWatchCount}</span>
            </Link>
          </li>
          <li>
            <Link href="/search?orderby=date" onClick={closeDrawers}>
              <span>Latest Releases</span>
            </Link>
          </li>
          <li>
            <Link href="/az-list" onClick={closeDrawers}>
              <span>A-Z Anime Index</span>
              <span className="badge-mini">{totalCount}</span>
            </Link>
          </li>
          <li>
            <Link href="/search?type=Hindi%20Dubbed%20Anime" onClick={closeDrawers}>
              <span>Anime</span>
              <span className="badge-mini">{animeCount}</span>
            </Link>
          </li>
          <li>
            <Link href="/search?type=MOVIE" onClick={closeDrawers}>
              <span>Movies</span>
              <span className="badge-mini">{moviesCount}</span>
            </Link>
          </li>
          <li>
            <Link href="/search?type=Cartoon" onClick={closeDrawers}>
              <span>Cartoon</span>
              <span className="badge-mini">{cartoonCount}</span>
            </Link>
          </li>
          <li>
            <Link href="/search?status=Ongoing" onClick={closeDrawers}>
              <span>Ongoing Series</span>
            </Link>
          </li>
          <li>
            <Link href="/search?status=Completed" onClick={closeDrawers}>
              <span>Completed Series</span>
            </Link>
          </li>
          <li>
            <Link href="/search?status=Fan%20Dubbed" onClick={closeDrawers}>
              <span>Fan Dubbed</span>
            </Link>
          </li>
          <li>
            <Link
              href="/search?status=Doraemon%20Movies%20Hindi%20Dubbed"
              onClick={closeDrawers}
            >
              <span>Doraemon Movies</span>
            </Link>
          </li>
          <li>
            <Link href="/#schedule-section" onClick={closeDrawers}>
              <span>Release Schedule</span>
            </Link>
          </li>
        </ul>

        <div className="drawer-sec-title">Popular Genres</div>
        <ul className="drawer-genres">
          {genres.map((genre) => (
            <li key={genre}>
              <Link
                href={`/search?genre=${encodeURIComponent(genre)}`}
                onClick={closeDrawers}
              >
                {genre}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      ) : null}

      {wlOpen ? (
      <aside
        className="drawer open"
        id="wl-drawer"
        aria-label="Saved Watchlist"
      >
        <div className="drawer-head">
          <h3>My Watchlist</h3>
          <button
            className="drawer-close"
            type="button"
            aria-label="Close"
            onClick={closeDrawers}
          >
            <Icon name="close" />
          </button>
        </div>

        <div id="wl-list">
          {watchlist.length === 0 ? (
            <div className="wl-empty">
              Your Watchlist is empty.
              <br />
              Open any anime and click <b>Save to Watchlist</b> to keep track of
              it here.
            </div>
          ) : wlLoading && watchlist.every((id) => !wlMap[id]) ? (
            <div className="wl-empty">Loading saved anime...</div>
          ) : (
            watchlist.map((id) => {
              const a = wlMap[id];
              if (!a) return null;
              return (
                <div className="wl-item" key={a.id}>
                  <Link href={`/anime/${a.id}`} onClick={closeDrawers}>
                    <SafeImage loading="lazy" decoding="async" width={48} height={68} src={a.poster} alt={a.nt} />
                  </Link>
                  <div className="wl-info">
                    <Link
                      className="wl-title clamp2"
                      href={`/anime/${a.id}`}
                      onClick={closeDrawers}
                    >
                      {a.nt}
                    </Link>
                    <div className="wl-meta">
                      {a.status}
                      {a.watch ? " · Live Watch" : ""}
                      {a.dlCount ? ` · ${a.dlCount} DL` : ""}
                    </div>
                  </div>
                  <button
                    className="wl-rm"
                    type="button"
                    title="Remove"
                    aria-label={`Remove ${a.nt} from watchlist`}
                    onClick={() => toggleWatchlist(a.id)}
                  >
                    <Icon name="close" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
      ) : null}
    </>
  );
}
