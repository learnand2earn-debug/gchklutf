"use client";

import React from "react";
import Link from "next/link";
import { useUI } from "@/context/WatchlistContext";
import {
  ALL_GENRES,
  LIVE_WATCH_COUNT,
  SUMMARY_BY_ID,
  TOTAL_ANIME_COUNT,
} from "@/lib/catalog";
import { SafeImage } from "@/components/SafeImage";

export function SiteDrawers() {
  const { watchlist, toggleWatchlist, navOpen, wlOpen, closeDrawers } = useUI();

  return (
    <>
      <div
        className={`drawer-overlay${navOpen || wlOpen ? " open" : ""}`}
        id="drawer-overlay"
        onClick={closeDrawers}
      />

      <nav
        className={`drawer${navOpen ? " open" : ""}`}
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
            <span className="mater-icons">close</span>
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
              <span className="badge-mini">{LIVE_WATCH_COUNT}</span>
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
              <span className="badge-mini">{TOTAL_ANIME_COUNT}</span>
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
            <Link href="/search?status=Anime%20Movies" onClick={closeDrawers}>
              <span>Anime Movies</span>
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

        <div className="drawer-sec-title">Genres</div>
        <ul className="drawer-genres">
          {ALL_GENRES.map((genre) => (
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

      <aside
        className={`drawer${wlOpen ? " open" : ""}`}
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
            <span className="mater-icons">close</span>
          </button>
        </div>

        <div id="wl-list">
          {watchlist.length === 0 ? (
            <div className="wl-empty">
              Your Watchlist is empty.
              <br />
              Open any anime and click <b>Save to Watchlist</b> to keep track of it
              here.
            </div>
          ) : (
            watchlist.map((id) => {
              const a = SUMMARY_BY_ID[id];
              if (!a) return null;
              return (
                <div className="wl-item" key={a.id}>
                  <Link href={`/anime/${a.id}`} onClick={closeDrawers}>
                    <SafeImage src={a.poster} alt={a.nt} />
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
                    <span className="mater-icons">close</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </>
  );
}
