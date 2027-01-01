import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";
import type {
  AuthUser,
  MobileSummary,
  ScreenRoute,
  TabKey,
  WatchHistoryItem,
} from "./types";
import { loadCatalog, type LoadedCatalog } from "./lib/catalog";
import {
  clearWatchHistory,
  getStoredAuthUser,
  loadWatchHistory,
  loadWatchlist,
  pushWatchHistory,
  saveWatchlist,
  signOutUser,
} from "./lib/nativeBridge";
import { AuthGate } from "./components/AuthGate";
import { AnimeCard } from "./components/AnimeCard";
import { DetailView } from "./components/DetailView";
import { WatchPlayerView } from "./components/WatchPlayerView";
import { SafePoster } from "./components/SafePoster";
import {
  BookmarkIcon,
  CloseIcon,
  GridIcon,
  HomeIcon,
  LogoutIcon,
  PlayCircleIcon,
  PlaySolidIcon,
  SearchIcon,
  ShuffleIcon,
  StarIcon,
  UserIcon,
} from "./components/Icons";

const PAGE_SIZE = 36;

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [catalog, setCatalog] = useState<LoadedCatalog | null>(null);
  const [watchlist, setWatchlist] = useState<number[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);

  // Navigation stack
  const [stack, setStack] = useState<ScreenRoute[]>([{ kind: "tab", tab: "home" }]);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [toast, setToast] = useState("");
  const lastBackPressRef = useRef(0);

  // Browse / Search / Category / Live state (isolated per tab so filters never clash!)
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCatFilter, setSearchCatFilter] = useState<"ALL" | "Hindi Dubbed Anime" | "MOVIE" | "Cartoon">("ALL");
  const [catFilter, setCatFilter] = useState<"ALL" | "Hindi Dubbed Anime" | "MOVIE" | "Cartoon">("ALL");
  const [liveCatFilter, setLiveCatFilter] = useState<"ALL" | "Hindi Dubbed Anime" | "MOVIE" | "Cartoon">("ALL");
  const [genreFilter, setGenreFilter] = useState<string>("ALL");
  const [watchOnlyFilter, setWatchOnlyFilter] = useState(false);
  const [sortBy, setSortBy] = useState<"popular" | "latest" | "rating">("popular");
  const [liveSortBy, setLiveSortBy] = useState<"popular" | "latest" | "rating">("popular");
  const [livePage, setLivePage] = useState(1);
  const [catPage, setCatPage] = useState(1);
  const [searchPage, setSearchPage] = useState(1);
  const [scheduleDayIdx, setScheduleDayIdx] = useState(0);

  const currentRoute = stack[stack.length - 1];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? "" : cur));
    }, 2200);
  }, []);

  // Boot: StatusBar + Auth + Catalog + Watchlist + History
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
      StatusBar.setBackgroundColor({ color: "#0d0f14" }).catch(() => {});
    }

    Promise.all([
      getStoredAuthUser(),
      loadCatalog(),
      loadWatchlist(),
      loadWatchHistory(),
    ]).then(([savedUser, loadedCat, savedWl, savedHist]) => {
      setUser(savedUser);
      setCatalog(loadedCat);
      setWatchlist(savedWl);
      setHistory(savedHist);
      setAuthChecked(true);
    });
  }, []);

  // Hardware Android Back button handler
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    const subPromise = CapApp.addListener("backButton", () => {
      setStack((prev) => {
        if (prev.length > 1) {
          return prev.slice(0, -1);
        }
        const top = prev[0];
        if (top.kind === "tab" && top.tab !== "home") {
          return [{ kind: "tab", tab: "home" }];
        }
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          CapApp.exitApp();
        } else {
          lastBackPressRef.current = now;
          showToast("Press back again to exit NiniAnimeNox");
        }
        return prev;
      });
    });
    return () => {
      subPromise.then((h) => h.remove()).catch(() => {});
    };
  }, [showToast]);

  // Spotlight auto-rotate on Home
  const spotlightItems = useMemo(() => {
    if (!catalog) return [];
    return catalog.collections.spotlight
      .map((id) => catalog.byId.get(id))
      .filter((x): x is MobileSummary => Boolean(x));
  }, [catalog]);

  useEffect(() => {
    if (spotlightItems.length <= 1) return;
    const t = setInterval(() => {
      setSpotlightIdx((i) => (i + 1) % spotlightItems.length);
    }, 6500);
    return () => clearInterval(t);
  }, [spotlightItems.length]);

  const navigateTab = useCallback((tab: TabKey) => {
    setStack([{ kind: "tab", tab }]);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const openDetail = useCallback((id: number) => {
    setStack((prev) => [...prev.slice(-14), { kind: "detail", id }]);
  }, []);

  const openWatch = useCallback((id: number, epIndex = 0) => {
    setStack((prev) => [...prev.slice(-14), { kind: "watch", id, epIndex }]);
  }, []);

  const goBack = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : [{ kind: "tab", tab: "home" }]));
  }, []);

  const handleToggleWatchlist = useCallback(
    (id: number) => {
      setWatchlist((prev) => {
        const exists = prev.includes(id);
        const next = exists ? prev.filter((x) => x !== id) : [id, ...prev];
        void saveWatchlist(next);
        showToast(exists ? "Removed from Watchlist" : "Saved to Watchlist");
        return next;
      });
    },
    [showToast]
  );

  const handleRecordHistory = useCallback((item: WatchHistoryItem) => {
    pushWatchHistory(item).then(setHistory).catch(() => {});
  }, []);

  const handleClearHistory = useCallback(async () => {
    await clearWatchHistory();
    setHistory([]);
    showToast("Watch history cleared");
  }, [showToast]);

  const handleSearchFromTitle = useCallback(
    (title: string) => {
      const cleaned = title
        .replace(/\s*(?:season\s*\d+|s\d+|part\s*\d+)\s*$/i, "")
        .trim();
      setSearchQuery(cleaned || title);
      setSearchCatFilter("ALL");
      setWatchOnlyFilter(false);
      setSearchPage(1);
      navigateTab("search");
    },
    [navigateTab]
  );

  const handleOpenCategory = useCallback(
    (type: "Hindi Dubbed Anime" | "MOVIE" | "Cartoon") => {
      setCatFilter(type);
      setGenreFilter("ALL");
      setCatPage(1);
      navigateTab("categories");
    },
    [navigateTab]
  );

  const handleOpenGenre = useCallback(
    (genre: string) => {
      setCatFilter("ALL");
      setGenreFilter(genre);
      setCatPage(1);
      navigateTab("categories");
    },
    [navigateTab]
  );

  const handleRandomPick = useCallback(() => {
    if (!catalog || catalog.summaries.length === 0) return;
    const pool = catalog.summaries.filter((s) => s.watch);
    const list = pool.length > 0 ? pool : catalog.summaries;
    const pick = list[Math.floor(Math.random() * list.length)];
    openDetail(pick.id);
  }, [catalog, openDetail]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setStack([{ kind: "tab", tab: "home" }]);
  }, []);

  // Precomputed lists
  const latestItems = useMemo(() => {
    if (!catalog) return [];
    return catalog.collections.latest
      .map((id) => catalog.byId.get(id))
      .filter((x): x is MobileSummary => Boolean(x))
      .slice(0, 20);
  }, [catalog]);

  const trendingItems = useMemo(() => {
    if (!catalog) return [];
    return catalog.collections.trending
      .map((id) => catalog.byId.get(id))
      .filter((x): x is MobileSummary => Boolean(x));
  }, [catalog]);

  const liveItems = useMemo(() => {
    if (!catalog) return [];
    const list = catalog.summaries.filter((s) => {
      if (!s.watch) return false;
      if (liveCatFilter !== "ALL" && s.type !== liveCatFilter) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (liveSortBy === "rating") return (b.score || 0) - (a.score || 0);
      if (liveSortBy === "latest") return (b.date || "").localeCompare(a.date || "");
      return b.viewsN - a.viewsN;
    });
  }, [catalog, liveCatFilter, liveSortBy]);

  const allLiveHomeItems = useMemo(() => {
    if (!catalog) return [];
    return catalog.summaries
      .filter((s) => Boolean(s.watch))
      .sort((a, b) => b.viewsN - a.viewsN)
      .slice(0, 14);
  }, [catalog]);

  const scheduleDays = useMemo(() => {
    if (!catalog?.collections?.schedule) return [];
    return Object.entries(catalog.collections.schedule).filter(
      ([, entries]) => Array.isArray(entries) && entries.length > 0
    );
  }, [catalog]);

  const visibleGenres = useMemo(() => {
    if (!catalog) return [];
    const top = catalog.meta.genres.slice(0, 22).map((g) => g.name);
    if (genreFilter !== "ALL" && !top.includes(genreFilter)) {
      return [genreFilter, ...top];
    }
    return top;
  }, [catalog, genreFilter]);

  const categoryItems = useMemo(() => {
    if (!catalog) return [];
    const list = catalog.summaries.filter((s) => {
      if (catFilter !== "ALL" && s.type !== catFilter) return false;
      if (genreFilter !== "ALL" && !s.genres.includes(genreFilter)) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === "rating") return (b.score || 0) - (a.score || 0);
      if (sortBy === "latest") return (b.date || "").localeCompare(a.date || "");
      return b.viewsN - a.viewsN;
    });
  }, [catalog, catFilter, genreFilter, sortBy]);

  const searchResults = useMemo(() => {
    if (!catalog) return [];
    const q = searchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const list = catalog.summaries.filter((s) => {
      if (watchOnlyFilter && !s.watch) return false;
      if (searchCatFilter !== "ALL" && s.type !== searchCatFilter) return false;
      if (tokens.length === 0) return true;
      const hay = `${s.en} ${s.nt} ${s.genres.join(" ")} ${(s.dubs || []).join(" ")}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
    return [...list].sort((a, b) => {
      if (q) {
        const aStarts = (a.en || a.nt).toLowerCase().startsWith(q) ? 1 : 0;
        const bStarts = (b.en || b.nt).toLowerCase().startsWith(q) ? 1 : 0;
        if (aStarts !== bStarts) return bStarts - aStarts;
      }
      if (sortBy === "rating") return (b.score || 0) - (a.score || 0);
      if (sortBy === "latest") return (b.date || "").localeCompare(a.date || "");
      return b.viewsN - a.viewsN;
    });
  }, [catalog, searchQuery, watchOnlyFilter, searchCatFilter, sortBy]);

  const watchlistItems = useMemo(() => {
    if (!catalog) return [];
    return watchlist
      .map((id) => catalog.byId.get(id))
      .filter((x): x is MobileSummary => Boolean(x));
  }, [catalog, watchlist]);

  // Splash loading
  if (!authChecked || !catalog) {
    return (
      <div className="boot-screen">
        <img src="./assets/img/logo.svg" alt="NiniAnimeNox" className="boot-logo" />
        <div className="boot-spinner" />
        <p className="boot-caption">Loading NiniAnimeNox...</p>
      </div>
    );
  }

  // Mandatory Gmail Login Gate
  if (!user) {
    return <AuthGate meta={catalog.meta} onSignedIn={setUser} />;
  }

  // Detail & Watch screens overlay the tab bar cleanly
  if (currentRoute.kind === "detail") {
    return (
      <div className="app-shell">
        <DetailView
          animeId={currentRoute.id}
          summary={catalog.byId.get(currentRoute.id)}
          allSummaries={catalog.summaries}
          inWatchlist={watchlist.includes(currentRoute.id)}
          onToggleWatchlist={handleToggleWatchlist}
          onBack={goBack}
          onOpenWatch={(id) => openWatch(id, 0)}
          onSelectAnime={openDetail}
          onSelectGenre={handleOpenGenre}
        />
        {toast ? <div className="app-toast">{toast}</div> : null}
      </div>
    );
  }

  if (currentRoute.kind === "watch") {
    return (
      <div className="app-shell">
        <WatchPlayerView
          animeId={currentRoute.id}
          initialEpIndex={currentRoute.epIndex || 0}
          summary={catalog.byId.get(currentRoute.id)}
          inWatchlist={watchlist.includes(currentRoute.id)}
          onToggleWatchlist={handleToggleWatchlist}
          onBack={goBack}
          onOpenDetail={openDetail}
          onRecordHistory={handleRecordHistory}
        />
        {toast ? <div className="app-toast">{toast}</div> : null}
      </div>
    );
  }

  const activeTab = currentRoute.tab;
  const hero = spotlightItems[spotlightIdx] || spotlightItems[0];

  return (
    <div className="app-shell">
      {/* Top Native App Header */}
      <header className="m-header">
        <button
          type="button"
          className="m-logo-btn"
          onClick={() => navigateTab("home")}
          aria-label="NiniAnimeNox Home"
        >
          <img src="./assets/img/logo.svg" alt="NiniAnimeNox" className="m-logo-img" />
        </button>
        <div className="m-header-actions">
          <button
            type="button"
            className="icon-btn"
            onClick={handleRandomPick}
            aria-label="Random Anime"
            title="Random Anime"
          >
            <ShuffleIcon size={19} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => navigateTab("search")}
            aria-label="Search"
          >
            <SearchIcon size={20} />
          </button>
          <button
            type="button"
            className="avatar-chip-btn"
            onClick={() => navigateTab("profile")}
            aria-label="Account Profile"
          >
            {user.photoUrl ? (
              <img src={user.photoUrl} alt={user.name} className="avatar-mini-img" />
            ) : (
              <span>{(user.name || user.email || "U")[0].toUpperCase()}</span>
            )}
          </button>
        </div>
      </header>

      {/* Tab Content */}
      <main className="m-main">
        {/* === HOME TAB === */}
        {activeTab === "home" ? (
          <div className="tab-view">
            {/* Hero Spotlight */}
            {hero ? (
              <section className="hero-banner">
                <SafePoster
                  src={hero.poster}
                  alt={hero.en || hero.nt}
                  className="hero-bg-img"
                  loading="eager"
                />
                <div className="hero-gradient" />
                <div className="hero-overlay">
                  <div className="hero-tags">
                    <span className="hero-badge-spot">SPOTLIGHT</span>
                    {hero.watch ? <span className="badge-live">● LIVE STREAM</span> : null}
                    {hero.score > 0 ? (
                      <span className="pill-gold">
                        <StarIcon size={11} /> {hero.score.toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                  <h1 className="hero-title">{hero.en || hero.nt}</h1>
                  <div className="hero-genres">{hero.genres.slice(0, 3).join(" · ")}</div>
                  <div className="hero-actions">
                    {hero.watch ? (
                      <button
                        type="button"
                        className="btn-hero-play"
                        onClick={() => openWatch(hero.id, 0)}
                      >
                        <PlaySolidIcon size={16} /> Watch Live
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="btn-hero-detail"
                      onClick={() => openDetail(hero.id)}
                    >
                      Details &amp; DL
                    </button>
                  </div>
                  <div className="hero-dots">
                    {spotlightItems.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        className={`hero-dot${idx === spotlightIdx ? " active" : ""}`}
                        onClick={() => setSpotlightIdx(idx)}
                        aria-label={`Spotlight ${idx + 1}`}
                      />
                    ))}
                  </div>
                </div>
              </section>
            ) : null}

            {/* Dedicated Categories Section: Anime, Movies, Cartoon */}
            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">Categories</h2>
                <span className="section-sub">{catalog.meta.totalTitles.toLocaleString()} titles</span>
              </div>
              <div className="cat-cards-grid">
                <button
                  type="button"
                  className="cat-card cat-anime"
                  onClick={() => handleOpenCategory("Hindi Dubbed Anime")}
                >
                  <span className="cat-card-tag">SERIES</span>
                  <strong>Anime</strong>
                  <span>{catalog.meta.animeCount.toLocaleString()} Hindi Dub</span>
                </button>
                <button
                  type="button"
                  className="cat-card cat-movies"
                  onClick={() => handleOpenCategory("MOVIE")}
                >
                  <span className="cat-card-tag">FILMS</span>
                  <strong>Movies</strong>
                  <span>{catalog.meta.movieCount.toLocaleString()} HD Movies</span>
                </button>
                <button
                  type="button"
                  className="cat-card cat-cartoon"
                  onClick={() => handleOpenCategory("Cartoon")}
                >
                  <span className="cat-card-tag">CLASSICS</span>
                  <strong>Cartoon</strong>
                  <span>{catalog.meta.cartoonCount.toLocaleString()} Cartoons</span>
                </button>
              </div>
            </section>

            {/* Continue Watching */}
            {history.length > 0 ? (
              <section className="home-section">
                <div className="section-row">
                  <h2 className="section-heading">Continue Watching</h2>
                </div>
                <div className="h-rail">
                  {history.slice(0, 10).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className="continue-card"
                      onClick={() => openWatch(h.id, h.epIndex)}
                    >
                      <div className="continue-poster">
                        <SafePoster src={h.poster} alt={h.title} className="m-poster-img" />
                        <div className="continue-play-overlay">
                          <PlaySolidIcon size={20} />
                        </div>
                        <span className="continue-ep-pill">{h.epLabel}</span>
                      </div>
                      <div className="m-card-title">{h.title}</div>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Live Watch Now */}
            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">Live Watch Now</h2>
                <button
                  type="button"
                  className="see-all-btn"
                  onClick={() => navigateTab("live")}
                >
                  See all ({catalog.meta.watchCount})
                </button>
              </div>
              <div className="h-rail">
                {allLiveHomeItems.map((item) => (
                  <AnimeCard key={item.id} item={item} onSelect={openDetail} compact />
                ))}
              </div>
            </section>

            {/* Latest Hindi Dubbed Releases */}
            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">Latest Releases</h2>
                <button
                  type="button"
                  className="see-all-btn"
                  onClick={() => {
                    setCatFilter("ALL");
                    setGenreFilter("ALL");
                    setSortBy("latest");
                    navigateTab("categories");
                  }}
                >
                  Browse all
                </button>
              </div>
              <div className="cards-grid-3">
                {latestItems.slice(0, 12).map((item) => (
                  <AnimeCard key={item.id} item={item} onSelect={openDetail} />
                ))}
              </div>
            </section>

            {/* Trending Now */}
            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">Trending Now</h2>
              </div>
              <div className="h-rail">
                {trendingItems.map((item) => (
                  <AnimeCard key={item.id} item={item} onSelect={openDetail} compact />
                ))}
              </div>
            </section>

            {/* Release Schedule */}
            {scheduleDays.length > 0 ? (
              <section className="home-section">
                <div className="section-row">
                  <h2 className="section-heading">Episode Schedule</h2>
                </div>
                <div className="chip-scroll">
                  {scheduleDays.map(([dateKey], idx) => (
                    <button
                      key={dateKey}
                      type="button"
                      className={`filter-pill${scheduleDayIdx === idx ? " active" : ""}`}
                      onClick={() => setScheduleDayIdx(idx)}
                    >
                      {dateKey}
                    </button>
                  ))}
                </div>
                <div className="schedule-list">
                  {(scheduleDays[scheduleDayIdx]?.[1] || []).slice(0, 8).map((entry, i) => (
                    <button
                      key={`${entry.title}-${i}`}
                      type="button"
                      className="schedule-row"
                      onClick={() => handleSearchFromTitle(entry.title)}
                    >
                      <span className="schedule-title">{entry.title}</span>
                      <span className="schedule-ep">{entry.episode}</span>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        ) : null}

        {/* === LIVE WATCH TAB === */}
        {activeTab === "live" ? (
          <div className="tab-view padded">
            <div className="tab-hero-head">
              <h1>Live Watch Streams</h1>
              <p>
                {liveItems.length} verified Hindi dubbed streams ·{" "}
                {catalog.meta.totalStreamEpisodes.toLocaleString()} episodes · 360p to 1080p HD
              </p>
            </div>
            <div className="chip-scroll">
              {(
                [
                  ["ALL", "All Live"],
                  ["Hindi Dubbed Anime", "Anime"],
                  ["MOVIE", "Movies"],
                  ["Cartoon", "Cartoon"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`filter-pill${liveCatFilter === val ? " active" : ""}`}
                  onClick={() => {
                    setLiveCatFilter(val);
                    setLivePage(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="sort-row">
              {(["popular", "latest", "rating"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`qual-chip${liveSortBy === s ? " active" : ""}`}
                  onClick={() => setLiveSortBy(s)}
                >
                  {s === "popular" ? "Popular" : s === "latest" ? "Latest" : "Top Rated"}
                </button>
              ))}
            </div>
            <div className="cards-grid-3">
              {liveItems.slice(0, livePage * PAGE_SIZE).map((item) => (
                <AnimeCard key={item.id} item={item} onSelect={openDetail} />
              ))}
            </div>
            {livePage * PAGE_SIZE < liveItems.length ? (
              <button
                type="button"
                className="btn-load-more"
                onClick={() => setLivePage((p) => p + 1)}
              >
                Load More ({liveItems.length - livePage * PAGE_SIZE} left)
              </button>
            ) : null}
          </div>
        ) : null}

        {/* === CATEGORIES TAB === */}
        {activeTab === "categories" ? (
          <div className="tab-view padded">
            <div className="tab-hero-head">
              <h1>Browse Catalog</h1>
              <p>{categoryItems.length.toLocaleString()} titles matching your filters</p>
            </div>

            <div className="chip-scroll">
              {(
                [
                  ["ALL", `All (${catalog.meta.totalTitles})`],
                  ["Hindi Dubbed Anime", `Anime (${catalog.meta.animeCount})`],
                  ["MOVIE", `Movies (${catalog.meta.movieCount})`],
                  ["Cartoon", `Cartoon (${catalog.meta.cartoonCount})`],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={`filter-pill${catFilter === val ? " active" : ""}`}
                  onClick={() => {
                    setCatFilter(val);
                    setCatPage(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="chip-scroll">
              <button
                type="button"
                className={`genre-chip${genreFilter === "ALL" ? " active" : ""}`}
                onClick={() => {
                  setGenreFilter("ALL");
                  setCatPage(1);
                }}
              >
                All Genres
              </button>
              {visibleGenres.map((gName) => (
                <button
                  key={gName}
                  type="button"
                  className={`genre-chip${genreFilter === gName ? " active" : ""}`}
                  onClick={() => {
                    setGenreFilter(gName);
                    setCatPage(1);
                  }}
                >
                  {gName}
                </button>
              ))}
            </div>

            <div className="sort-row">
              {(["popular", "latest", "rating"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`qual-chip${sortBy === s ? " active" : ""}`}
                  onClick={() => setSortBy(s)}
                >
                  {s === "popular" ? "Popular" : s === "latest" ? "Latest" : "Top Rated"}
                </button>
              ))}
            </div>

            <div className="cards-grid-3">
              {categoryItems.slice(0, catPage * PAGE_SIZE).map((item) => (
                <AnimeCard key={item.id} item={item} onSelect={openDetail} />
              ))}
            </div>
            {catPage * PAGE_SIZE < categoryItems.length ? (
              <button
                type="button"
                className="btn-load-more"
                onClick={() => setCatPage((p) => p + 1)}
              >
                Load More ({categoryItems.length - catPage * PAGE_SIZE} remaining)
              </button>
            ) : null}
          </div>
        ) : null}

        {/* === SEARCH TAB === */}
        {activeTab === "search" ? (
          <div className="tab-view padded">
            <div className="search-box-sticky">
              <div className="search-input-wrap">
                <SearchIcon size={18} className="search-icon-muted" />
                <input
                  id="mobile-search-input"
                  name="searchQuery"
                  type="search"
                  aria-label="Search anime, movies, cartoons"
                  className="search-input-field"
                  placeholder="Search anime, movies, cartoons, dubs..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchPage(1);
                  }}
                  autoFocus
                />
                {searchQuery ? (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                  >
                    <CloseIcon size={16} />
                  </button>
                ) : null}
              </div>

              <div className="chip-scroll">
                <button
                  type="button"
                  className={`filter-pill${watchOnlyFilter ? " active" : ""}`}
                  onClick={() => {
                    setWatchOnlyFilter((v) => !v);
                    setSearchPage(1);
                  }}
                >
                  ● Live Watch Only
                </button>
                {(
                  [
                    ["ALL", "All"],
                    ["Hindi Dubbed Anime", "Anime"],
                    ["MOVIE", "Movies"],
                    ["Cartoon", "Cartoon"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={`filter-pill${searchCatFilter === val ? " active" : ""}`}
                    onClick={() => {
                      setSearchCatFilter(val);
                      setSearchPage(1);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="search-count-bar">
              {searchResults.length.toLocaleString()} results
              {searchQuery ? ` for "${searchQuery}"` : ""}
            </div>

            {searchResults.length === 0 ? (
              <div className="empty-state">
                <p>No titles matched "{searchQuery}".</p>
                <button
                  type="button"
                  className="mini-btn primary"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchCatFilter("ALL");
                    setWatchOnlyFilter(false);
                  }}
                >
                  Reset Filters
                </button>
              </div>
            ) : (
              <>
                <div className="cards-grid-3">
                  {searchResults.slice(0, searchPage * PAGE_SIZE).map((item) => (
                    <AnimeCard key={item.id} item={item} onSelect={openDetail} />
                  ))}
                </div>
                {searchPage * PAGE_SIZE < searchResults.length ? (
                  <button
                    type="button"
                    className="btn-load-more"
                    onClick={() => setSearchPage((p) => p + 1)}
                  >
                    Load More ({searchResults.length - searchPage * PAGE_SIZE} more)
                  </button>
                ) : null}
              </>
            )}
          </div>
        ) : null}

        {/* === PROFILE & WATCHLIST TAB === */}
        {activeTab === "profile" ? (
          <div className="tab-view padded">
            <section className="profile-card">
              <div className="profile-avatar-lg">
                {user.photoUrl ? (
                  <img src={user.photoUrl} alt={user.name} />
                ) : (
                  <span>{(user.name || user.email || "U")[0].toUpperCase()}</span>
                )}
              </div>
              <div className="profile-info">
                <h2>{user.name}</h2>
                <p className="profile-email">{user.email}</p>
                <span className="profile-provider-badge">
                  Google Gmail Verified
                </span>
              </div>
            </section>

            <div className="profile-stats-row">
              <div className="p-stat-box">
                <strong>{watchlistItems.length}</strong>
                <span>Watchlist</span>
              </div>
              <div className="p-stat-box">
                <strong>{history.length}</strong>
                <span>Watched</span>
              </div>
              <div className="p-stat-box">
                <strong>{catalog.meta.totalTitles.toLocaleString()}</strong>
                <span>Catalog</span>
              </div>
            </div>

            {history.length > 0 ? (
              <section className="home-section">
                <div className="section-row">
                  <h2 className="section-heading">Recently Watched ({history.length})</h2>
                  <button
                    type="button"
                    className="see-all-btn"
                    onClick={handleClearHistory}
                  >
                    Clear
                  </button>
                </div>
                <div className="h-rail">
                  {history.slice(0, 10).map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      className="continue-card"
                      onClick={() => openWatch(h.id, h.epIndex)}
                    >
                      <div className="continue-poster">
                        <SafePoster src={h.poster} alt={h.title} className="m-poster-img" />
                        <div className="continue-play-overlay">
                          <PlaySolidIcon size={20} />
                        </div>
                        <span className="continue-ep-pill">{h.epLabel}</span>
                      </div>
                      <div className="m-card-title">{h.title}</div>
                    </button>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">
                  <BookmarkIcon size={17} filled /> My Watchlist ({watchlistItems.length})
                </h2>
              </div>
              {watchlistItems.length === 0 ? (
                <div className="empty-inline">
                  Tap the bookmark icon on any Anime, Movie, or Cartoon to save it here.
                </div>
              ) : (
                <div className="cards-grid-3">
                  {watchlistItems.map((item) => (
                    <AnimeCard key={item.id} item={item} onSelect={openDetail} />
                  ))}
                </div>
              )}
            </section>

            <button
              type="button"
              className="btn-signout"
              onClick={handleSignOut}
            >
              <LogoutIcon size={18} />
              <span>Sign Out ({user.email})</span>
            </button>

            <div className="app-version-foot">
              NiniAnimeNox Android App v1.0.0 · Complete Bundled Catalog
            </div>
          </div>
        ) : null}
      </main>

      {/* Bottom Native Navigation Bar */}
      <nav className="bottom-nav" aria-label="Bottom navigation">
        <button
          type="button"
          className={`bnav-item${activeTab === "home" ? " active" : ""}`}
          onClick={() => navigateTab("home")}
        >
          <HomeIcon size={21} />
          <span>Home</span>
        </button>
        <button
          type="button"
          className={`bnav-item${activeTab === "live" ? " active" : ""}`}
          onClick={() => navigateTab("live")}
        >
          <PlayCircleIcon size={21} />
          <span>Live</span>
        </button>
        <button
          type="button"
          className={`bnav-item${activeTab === "categories" ? " active" : ""}`}
          onClick={() => navigateTab("categories")}
        >
          <GridIcon size={21} />
          <span>Categories</span>
        </button>
        <button
          type="button"
          className={`bnav-item${activeTab === "search" ? " active" : ""}`}
          onClick={() => navigateTab("search")}
        >
          <SearchIcon size={21} />
          <span>Search</span>
        </button>
        <button
          type="button"
          className={`bnav-item${activeTab === "profile" ? " active" : ""}`}
          onClick={() => navigateTab("profile")}
        >
          <UserIcon size={21} />
          <span>Profile</span>
        </button>
      </nav>

      {toast ? <div className="app-toast">{toast}</div> : null}
    </div>
  );
}
