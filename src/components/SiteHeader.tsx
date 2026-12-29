"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useUI } from "@/context/WatchlistContext";
import { ANIME_SUMMARIES, normSearchText } from "@/lib/catalog";
import { SafeImage } from "@/components/SafeImage";

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { watchlist, toggleNav, toggleWl } = useUI();

  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState("");
  const [searchKey, setSearchKey] = useState("");

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", onClickOutside);
    return () => document.removeEventListener("click", onClickOutside);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileSearchOpen(false);
    setSearchKey(typeof window !== "undefined" ? window.location.search : "");
  }, [pathname]);

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return ANIME_SUMMARIES.filter((a) => normSearchText(a).includes(q)).slice(0, 8);
  }, [query]);

  const handleDesktopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const handleMobileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(mobileQuery)}`);
  };

  const handleRandomAnime = () => {
    if (!ANIME_SUMMARIES.length) return;
    const pick = ANIME_SUMMARIES[Math.floor(Math.random() * ANIME_SUMMARIES.length)];
    router.push(`/anime/${pick.id}`);
  };

  const sp = new URLSearchParams(searchKey);
  const watchParam = sp.get("watch");
  const statusParam = sp.get("status");

  const isHome = pathname === "/";
  const isAz = pathname === "/az-list";
  const isLive = pathname === "/search" && watchParam === "1";
  const isOngoing = pathname === "/search" && statusParam === "Ongoing";
  const isMovies = pathname === "/search" && statusParam === "Anime Movies";
  const isBrowse = pathname === "/search" && !isLive && !isOngoing && !isMovies;

  return (
    <header id="site-header">
      <div className="h-inner">
        <div className="h-left">
          <button
            className="h-menu"
            id="menu-btn"
            type="button"
            aria-label="Open menu"
            onClick={toggleNav}
          >
            <span className="mater-icons">menu</span>
          </button>
          <Link className="logo-link" href="/">
            <img src="/assets/img/logo.svg" alt="NiniAnimeNox" />
          </Link>
          <nav className="h-nav" aria-label="Main navigation">
            <Link href="/" className={isHome ? "active" : undefined}>
              Home
            </Link>
            <Link
              href="/search?watch=1"
              className={`nav-live${isLive ? " active" : ""}`}
            >
              <span className="live-dot" />
              Live Watch
            </Link>
            <Link
              href="/search?status=Ongoing"
              className={isOngoing ? "active" : undefined}
            >
              Ongoing
            </Link>
            <Link
              href="/search?status=Anime%20Movies"
              className={isMovies ? "active" : undefined}
            >
              Movies
            </Link>
            <Link href="/az-list" className={isAz ? "active" : undefined}>
              A-Z Index
            </Link>
            <Link href="/search" className={isBrowse ? "active" : undefined}>
              Browse
            </Link>
          </nav>
        </div>

        <div className="h-right">
          <div className="h-search" ref={searchWrapRef}>
            <form onSubmit={handleDesktopSubmit} autoComplete="off">
              <span className="mater-icons s-ico">search</span>
              <input
                id="search-input"
                type="text"
                name="q"
                aria-label="Search anime"
                placeholder="Search 370+ Hindi anime..."
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  setDropdownOpen(val.trim().length >= 2);
                }}
                onFocus={() => {
                  if (query.trim().length >= 2) setDropdownOpen(true);
                }}
              />
              <Link className="s-filter" href="/search">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    d="M21.25 12H8.895m-4.361 0H2.75m18.5 6.607h-5.748m-4.361 0H2.75m18.5-13.214h-3.105m-4.361 0H2.75m13.214 2.18a2.18 2.18 0 1 0 0-4.36a2.18 2.18 0 0 0 0 4.36Zm-9.25 6.607a2.18 2.18 0 1 0 0-4.36a2.18 2.18 0 0 0 0 4.36Zm6.607 6.608a2.18 2.18 0 1 0 0-4.361a2.18 2.18 0 0 0 0 4.36Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                  />
                </svg>
                <span>Filter</span>
              </Link>
              <div
                className={`h-dropdown${dropdownOpen ? " open" : ""}`}
                id="search-dropdown"
              >
                <div className="items" id="dd-items">
                  {searchHits.length > 0 ? (
                    searchHits.map((a) => (
                      <Link
                        key={a.id}
                        className="sr-item"
                        href={`/anime/${a.id}`}
                        onClick={() => setDropdownOpen(false)}
                      >
                        <SafeImage loading="lazy" src={a.poster} alt="" />
                        <div>
                          <div className="t clamp2">{a.nt}</div>
                          <div className="m">
                            <span>{a.status}</span>
                            {a.watch ? (
                              <span className="sr-tag-live">Live Watch</span>
                            ) : null}
                            {a.dlCount ? <span>{a.dlCount} Downloads</span> : null}
                          </div>
                        </div>
                      </Link>
                    ))
                  ) : (
                    <div className="sr-none">No matching anime found</div>
                  )}
                </div>
                <Link
                  className="sr-viewall"
                  id="dd-viewall"
                  href={`/search?q=${encodeURIComponent(query)}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  View all results <span className="mater-icons">arrow_forward</span>
                </Link>
              </div>
            </form>
          </div>

          <button
            className="icon-btn h-search-btn"
            id="m-search-btn"
            type="button"
            aria-label="Search"
            onClick={() => {
              setMobileSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  setTimeout(() => mobileInputRef.current?.focus(), 0);
                }
                return next;
              });
            }}
          >
            <span className="mater-icons">search</span>
          </button>

          <button
            className="icon-btn"
            id="random-anime"
            type="button"
            title="Random anime"
            aria-label="Random anime"
            onClick={handleRandomAnime}
          >
            <span className="mater-icons">shuffle</span>
          </button>

          <button
            className="wl-btn"
            id="wl-open"
            type="button"
            onClick={toggleWl}
          >
            <span className="mater-icons">bookmark</span>
            <span className="wl-label">Watchlist</span>
            <span className="wl-count" id="wl-count">
              {watchlist.length}
            </span>
          </button>
        </div>
      </div>

      <div className={`h-msearch${mobileSearchOpen ? " open" : ""}`} id="m-search">
        <form id="m-search-form" onSubmit={handleMobileSubmit}>
          <input
            ref={mobileInputRef}
            id="m-search-input"
            type="text"
            name="q"
            aria-label="Search anime"
            placeholder="Search 370+ Hindi anime..."
            value={mobileQuery}
            onChange={(e) => setMobileQuery(e.target.value)}
          />
        </form>
      </div>
    </header>
  );
}
