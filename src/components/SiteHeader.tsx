"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useUI } from "@/context/WatchlistContext";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";

interface SearchHit {
  id: number;
  nt: string;
  poster: string;
  status: string;
  watch: string;
  dlCount: number;
}

interface SiteHeaderProps {
  totalCount: number;
}

function HeaderNavLinks() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const watchParam = searchParams.get("watch");
  const statusParam = searchParams.get("status");
  const typeParam = searchParams.get("type");

  const isHome = pathname === "/";
  const isAz = pathname === "/az-list";
  const isLive = pathname === "/search" && watchParam === "1";
  const isAnime = pathname === "/search" && typeParam === "Hindi Dubbed Anime";
  const isMovies =
    pathname === "/search" &&
    (typeParam === "MOVIE" || statusParam === "Movie" || statusParam === "Anime Movies");
  const isCartoon = pathname === "/search" && typeParam === "Cartoon";
  const isBrowse =
    pathname === "/search" && !isLive && !isAnime && !isMovies && !isCartoon;

  return (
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
        href="/search?type=Hindi%20Dubbed%20Anime"
        className={isAnime ? "active" : undefined}
      >
        Anime
      </Link>
      <Link
        href="/search?type=MOVIE"
        className={isMovies ? "active" : undefined}
      >
        Movies
      </Link>
      <Link
        href="/search?type=Cartoon"
        className={isCartoon ? "active" : undefined}
      >
        Cartoon
      </Link>
      <Link href="/az-list" className={isAz ? "active" : undefined}>
        A-Z Index
      </Link>
      <Link href="/search" className={isBrowse ? "active" : undefined}>
        Browse
      </Link>
    </nav>
  );
}

function HeaderNavFallback() {
  return (
    <nav className="h-nav" aria-label="Main navigation">
      <Link href="/">Home</Link>
      <Link href="/search?watch=1" className="nav-live">
        <span className="live-dot" />
        Live Watch
      </Link>
      <Link href="/search?type=Hindi%20Dubbed%20Anime">Anime</Link>
      <Link href="/search?type=MOVIE">Movies</Link>
      <Link href="/search?type=Cartoon">Cartoon</Link>
      <Link href="/az-list">A-Z Index</Link>
      <Link href="/search">Browse</Link>
    </nav>
  );
}

export function SiteHeader({ totalCount }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { watchlist, toggleNav, toggleWl } = useUI();

  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchHits, setSearchHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState("");
  const [mobileHits, setMobileHits] = useState<SearchHit[]>([]);
  const [mobileSearching, setMobileSearching] = useState(false);
  const [randomLoading, setRandomLoading] = useState(false);

  const searchWrapRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchWrapRef.current &&
        !searchWrapRef.current.contains(e.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("click", onClickOutside);
    return () => document.removeEventListener("click", onClickOutside);
  }, []);

  useEffect(() => {
    setDropdownOpen(false);
    setMobileSearchOpen(false);
  }, [pathname]);

  // Desktop live search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchHits([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=8`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { items?: SearchHit[] };
        setSearchHits(data.items || []);
      } catch {
        // Ignore aborted or failed requests
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Mobile live search (completely isolated below header row — never collides with logo)
  useEffect(() => {
    const trimmed = mobileQuery.trim();
    if (!mobileSearchOpen || trimmed.length < 2) {
      setMobileHits([]);
      setMobileSearching(false);
      return;
    }

    const controller = new AbortController();
    setMobileSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { items?: SearchHit[] };
        setMobileHits(data.items || []);
      } catch {
        // Ignore aborted or failed requests
      } finally {
        if (!controller.signal.aborted) {
          setMobileSearching(false);
        }
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [mobileQuery, mobileSearchOpen]);

  const handleDesktopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setDropdownOpen(false);
    router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  };

  const handleMobileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setMobileSearchOpen(false);
    router.push(`/search?q=${encodeURIComponent(mobileQuery.trim())}`);
  };

  const handleRandomAnime = async () => {
    if (randomLoading) return;
    setRandomLoading(true);
    try {
      const res = await fetch("/api/random", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { id?: number | null };
      if (data.id) {
        router.push(`/anime/${data.id}`);
      }
    } catch {
      // Ignore network errors
    } finally {
      setRandomLoading(false);
    }
  };

  const placeholderText = `Search ${totalCount.toLocaleString("en-US")}+ titles...`;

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
            <Icon name="menu" />
          </button>
          <Link className="logo-link" href="/">
            <img src="/assets/img/logo.svg" alt="NiniAnimeNox" width={198} height={36} />
          </Link>
          <Suspense fallback={<HeaderNavFallback />}>
            <HeaderNavLinks />
          </Suspense>
        </div>

        <div className="h-right">
          <div className="h-search" ref={searchWrapRef}>
            <form onSubmit={handleDesktopSubmit} autoComplete="off">
              <Icon name="search" className="s-ico" />
              <input
                id="search-input"
                type="text"
                name="q"
                aria-label="Search anime"
                placeholder={placeholderText}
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
                  {searching ? (
                    <div className="sr-none">Searching...</div>
                  ) : searchHits.length > 0 ? (
                    searchHits.map((a) => (
                      <Link
                        key={a.id}
                        className="sr-item"
                        href={`/anime/${a.id}`}
                        onClick={() => setDropdownOpen(false)}
                      >
                        <SafeImage loading="lazy" decoding="async" width={42} height={58} src={a.poster} alt="" />
                        <div>
                          <div className="t clamp2">{a.nt}</div>
                          <div className="m">
                            <span>{a.status}</span>
                            {a.watch ? (
                              <span className="sr-tag-live">Live Watch</span>
                            ) : null}
                            {a.dlCount ? (
                              <span>{a.dlCount} Downloads</span>
                            ) : null}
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
                  href={`/search?q=${encodeURIComponent(query.trim())}`}
                  onClick={() => setDropdownOpen(false)}
                >
                  View all results <Icon name="arrow_forward" />
                </Link>
              </div>
            </form>
          </div>

          <button
            className={`icon-btn h-search-btn${mobileSearchOpen ? " active" : ""}`}
            id="m-search-btn"
            type="button"
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            aria-expanded={mobileSearchOpen}
            onClick={() => {
              setMobileSearchOpen((prev) => {
                const next = !prev;
                if (next) {
                  setTimeout(() => mobileInputRef.current?.focus(), 20);
                }
                return next;
              });
            }}
          >
            <Icon name={mobileSearchOpen ? "close" : "search"} />
          </button>

          <button
            className="icon-btn"
            id="random-anime"
            type="button"
            title="Random anime"
            aria-label="Random anime"
            disabled={randomLoading}
            onClick={handleRandomAnime}
          >
            <Icon name="shuffle" />
          </button>

          <button
            className="wl-btn"
            id="wl-open"
            type="button"
            title="Watchlist"
            onClick={toggleWl}
          >
            <Icon name="bookmark" />
            <span className="wl-label">Watchlist</span>
            <span className="wl-count" id="wl-count">
              {watchlist.length}
            </span>
          </button>
        </div>
      </div>

      {mobileSearchOpen ? (
        <div className="h-msearch open" id="m-search">
          <form id="m-search-form" className="m-search-form" onSubmit={handleMobileSubmit} autoComplete="off">
            <div className="m-search-field">
              <Icon name="search" className="m-search-ico" />
              <input
                ref={mobileInputRef}
                id="m-search-input"
                type="search"
                name="q"
                aria-label="Search anime"
                placeholder={placeholderText}
                value={mobileQuery}
                onChange={(e) => setMobileQuery(e.target.value)}
              />
              {mobileQuery ? (
                <button
                  type="button"
                  className="m-search-clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setMobileQuery("");
                    mobileInputRef.current?.focus();
                  }}
                >
                  <Icon name="close" />
                </button>
              ) : null}
            </div>
            <button type="submit" className="m-search-go">
              Search
            </button>
          </form>

          {mobileQuery.trim().length >= 2 ? (
            <div className="m-search-results" id="m-search-results">
              {mobileSearching ? (
                <div className="sr-none">Searching...</div>
              ) : mobileHits.length > 0 ? (
                <>
                  <div className="items">
                    {mobileHits.map((a) => (
                      <Link
                        key={a.id}
                        className="sr-item"
                        href={`/anime/${a.id}`}
                        onClick={() => setMobileSearchOpen(false)}
                      >
                        <SafeImage loading="lazy" decoding="async" width={42} height={58} src={a.poster} alt="" />
                        <div>
                          <div className="t clamp2">{a.nt}</div>
                          <div className="m">
                            <span>{a.status}</span>
                            {a.watch ? (
                              <span className="sr-tag-live">Live Watch</span>
                            ) : null}
                            {a.dlCount ? (
                              <span>{a.dlCount} Downloads</span>
                            ) : null}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                  <Link
                    className="sr-viewall"
                    href={`/search?q=${encodeURIComponent(mobileQuery.trim())}`}
                    onClick={() => setMobileSearchOpen(false)}
                  >
                    View all results <Icon name="arrow_forward" />
                  </Link>
                </>
              ) : (
                <div className="sr-none">No matching anime found</div>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
