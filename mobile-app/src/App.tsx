import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App as CapApp } from "@capacitor/app";
import { StatusBar, Style } from "@capacitor/status-bar";
import { Capacitor } from "@capacitor/core";
import type {
  AuthUser,
  DownloadProgressEvent,
  MobileSummary,
  OfflineVaultItem,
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
import {
  clearAllOfflineDownloads,
  deleteOfflineDownload,
  formatBytes,
  listOfflineDownloads,
  playOfflineDownload,
  subscribeDownloadProgress,
} from "./lib/offlineVault";
import {
  applyLiveUpdate,
  checkForLiveUpdate,
  getAppVersionInfo,
  requestUpdateNotifications,
  subscribeOtaProgress,
  type AppVersionInfo,
  type OtaProgressEvent,
  type UpdateCheckResult,
} from "./lib/liveUpdater";
import { AuthGate } from "./components/AuthGate";
import { AnimeCard } from "./components/AnimeCard";
import { DetailView } from "./components/DetailView";
import { WatchPlayerView } from "./components/WatchPlayerView";
import { SafePoster } from "./components/SafePoster";
import { UpdateModal } from "./components/UpdateModal";
import {
  BookmarkIcon,
  CloseIcon,
  DownloadIcon,
  HomeIcon,
  LockIcon,
  LogoutIcon,
  PlayCircleIcon,
  PlaySolidIcon,
  RefreshIcon,
  SearchIcon,
  ShuffleIcon,
  StarIcon,
  TrashIcon,
  UserIcon,
} from "./components/Icons";

const PAGE_SIZE = 36;

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [catalog, setCatalog] = useState<LoadedCatalog | null>(null);
  const [watchlist, setWatchlist] = useState<number[]>([]);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);

  // Private In-App Offline Downloads Vault
  const [vaultItems, setVaultItems] = useState<OfflineVaultItem[]>([]);
  const [vaultTotalBytes, setVaultTotalBytes] = useState(0);
  const [activeProgress, setActiveProgress] = useState<
    Record<string, DownloadProgressEvent>
  >({});

  // Live OTA Self-Updater State
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo>({
    versionName: "1.1.0",
    otaVersion: 1,
    hasOtaBundle: false,
  });
  const [availableUpdate, setAvailableUpdate] = useState<UpdateCheckResult | null>(null);
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [applyingUpdate, setApplyingUpdate] = useState(false);
  const [otaProgress, setOtaProgress] = useState<OtaProgressEvent | null>(null);

  // Navigation stack
  const [stack, setStack] = useState<ScreenRoute[]>([{ kind: "tab", tab: "home" }]);
  const [spotlightIdx, setSpotlightIdx] = useState(0);
  const [toast, setToast] = useState("");
  const lastBackPressRef = useRef(0);

  // Browse / Search / Live state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchCatFilter, setSearchCatFilter] = useState<
    "ALL" | "Hindi Dubbed Anime" | "MOVIE" | "Cartoon"
  >("ALL");
  const [genreFilter, setGenreFilter] = useState<string>("ALL");
  const [watchOnlyFilter, setWatchOnlyFilter] = useState(false);
  const [sortBy, setSortBy] = useState<"popular" | "latest" | "rating">("popular");
  const [liveCatFilter, setLiveCatFilter] = useState<
    "ALL" | "Hindi Dubbed Anime" | "MOVIE" | "Cartoon"
  >("ALL");
  const [liveSortBy, setLiveSortBy] = useState<"popular" | "latest" | "rating">("popular");
  const [livePage, setLivePage] = useState(1);
  const [searchPage, setSearchPage] = useState(1);
  const [scheduleDayIdx, setScheduleDayIdx] = useState(0);

  const currentRoute = stack[stack.length - 1];

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((cur) => (cur === msg ? "" : cur));
    }, 2400);
  }, []);

  const refreshVault = useCallback(() => {
    listOfflineDownloads()
      .then(({ items, totalBytes }) => {
        setVaultItems(items);
        setVaultTotalBytes(totalBytes);
      })
      .catch(() => {});
  }, []);

  // Boot: StatusBar + Auth + Catalog + Watchlist + History + Private Vault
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
      listOfflineDownloads(),
    ]).then(([savedUser, loadedCat, savedWl, savedHist, vault]) => {
      setUser(savedUser);
      setCatalog(loadedCat);
      setWatchlist(savedWl);
      setHistory(savedHist);
      setVaultItems(vault.items);
      setVaultTotalBytes(vault.totalBytes);
      setAuthChecked(true);
    });

    const unsub = subscribeDownloadProgress((ev) => {
      setActiveProgress((prev) => {
        const next = { ...prev };
        if (ev.status === "done" || ev.status === "cancelled" || ev.status === "error") {
          delete next[ev.key];
        } else {
          next[ev.key] = ev;
        }
        return next;
      });
      if (ev.status === "done") {
        refreshVault();
        showToast("Download complete! Saved privately in App Downloads.");
      } else if (ev.status === "error" || ev.status === "needs-mirror") {
        showToast(ev.error || "Download interrupted — tap again to retry.");
      }
    });

    const unsubOta = subscribeOtaProgress((ev) => {
      setOtaProgress(ev);
      if (ev.stage === "error") {
        setApplyingUpdate(false);
        showToast(ev.message || "Update failed — please try again");
      }
    });

    getAppVersionInfo().then(setVersionInfo).catch(() => {});

    return () => {
      unsub();
      unsubOta();
    };
  }, [refreshVault, showToast]);

  // Ask Android 13+ notification permission & auto-check for OTA updates once signed in
  useEffect(() => {
    if (!user) return;
    requestUpdateNotifications().catch(() => {});
    checkForLiveUpdate(true)
      .then((res) => {
        if (res.updateAvailable) {
          setAvailableUpdate(res);
          setShowUpdateModal(true);
        }
      })
      .catch(() => {});
  }, [user]);

  const handleManualUpdateCheck = useCallback(async () => {
    setCheckingUpdate(true);
    try {
      const res = await checkForLiveUpdate(false);
      if (res.updateAvailable) {
        setAvailableUpdate(res);
        setShowUpdateModal(true);
      } else {
        showToast(`You are on the latest version (v${res.currentVersion})`);
      }
    } finally {
      setCheckingUpdate(false);
    }
  }, [showToast]);

  const handleApplyUpdate = useCallback(async () => {
    if (!availableUpdate?.bundleUrl || !availableUpdate.latestOtaVersion) return;
    setApplyingUpdate(true);
    setOtaProgress({
      stage: "downloading",
      percent: 8,
      message: "Starting in-app update...",
    });
    try {
      await applyLiveUpdate({
        bundleUrl: availableUpdate.bundleUrl,
        otaVersion: availableUpdate.latestOtaVersion,
        versionName: availableUpdate.latestVersion || versionInfo.versionName,
      });
    } catch (e) {
      setApplyingUpdate(false);
      setOtaProgress(null);
      showToast(e instanceof Error ? e.message : "Update failed");
    }
  }, [availableUpdate, versionInfo.versionName, showToast]);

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

  const downloadsByKey = useMemo(() => {
    const map = new Map<string, OfflineVaultItem>();
    for (const item of vaultItems) {
      map.set(item.key, item);
    }
    return map;
  }, [vaultItems]);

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
    setStack((prev) =>
      prev.length > 1 ? prev.slice(0, -1) : [{ kind: "tab", tab: "home" }]
    );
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
      setGenreFilter("ALL");
      setWatchOnlyFilter(false);
      setSearchPage(1);
      navigateTab("search");
    },
    [navigateTab]
  );

  const handleOpenCategory = useCallback(
    (type: "Hindi Dubbed Anime" | "MOVIE" | "Cartoon") => {
      setSearchQuery("");
      setSearchCatFilter(type);
      setGenreFilter("ALL");
      setWatchOnlyFilter(false);
      setSearchPage(1);
      navigateTab("search");
    },
    [navigateTab]
  );

  const handleOpenGenre = useCallback(
    (genre: string) => {
      setSearchQuery("");
      setSearchCatFilter("ALL");
      setGenreFilter(genre);
      setWatchOnlyFilter(false);
      setSearchPage(1);
      navigateTab("search");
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

  const handleDeleteVaultItem = useCallback(
    async (key: string) => {
      await deleteOfflineDownload(key);
      refreshVault();
      showToast("Removed from App Downloads");
    },
    [refreshVault, showToast]
  );

  const handleClearVault = useCallback(async () => {
    await clearAllOfflineDownloads();
    refreshVault();
    showToast("Cleared all private app downloads");
  }, [refreshVault, showToast]);

  const handlePlayVaultItem = useCallback(
    async (item: OfflineVaultItem) => {
      const played = await playOfflineDownload(item.key);
      if (!played) {
        showToast("Offline playback runs natively on Android APK");
      }
    },
    [showToast]
  );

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
    const top = catalog.meta.genres.slice(0, 18).map((g) => g.name);
    if (genreFilter !== "ALL" && !top.includes(genreFilter)) {
      return [genreFilter, ...top];
    }
    return top;
  }, [catalog, genreFilter]);

  const searchResults = useMemo(() => {
    if (!catalog) return [];
    const q = searchQuery.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const list = catalog.summaries.filter((s) => {
      if (watchOnlyFilter && !s.watch) return false;
      if (searchCatFilter !== "ALL" && s.type !== searchCatFilter) return false;
      if (genreFilter !== "ALL" && !s.genres.includes(genreFilter)) return false;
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
  }, [catalog, searchQuery, watchOnlyFilter, searchCatFilter, genreFilter, sortBy]);

  const watchlistItems = useMemo(() => {
    if (!catalog) return [];
    return watchlist
      .map((id) => catalog.byId.get(id))
      .filter((x): x is MobileSummary => Boolean(x));
  }, [catalog, watchlist]);

  const activeDownloadsList = Object.values(activeProgress);

  if (!authChecked || !catalog) {
    return (
      <div className="boot-screen">
        <img src="./assets/img/logo.svg" alt="NiniAnimeNox" className="boot-logo" />
        <div className="boot-spinner" />
        <p className="boot-caption">Loading NiniAnimeNox...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        meta={catalog.meta}
        posters={catalog.summaries.slice(0, 36)}
        onSignedIn={setUser}
      />
    );
  }

  if (currentRoute.kind === "detail") {
    return (
      <div className="app-shell">
        <DetailView
          animeId={currentRoute.id}
          summary={catalog.byId.get(currentRoute.id)}
          allSummaries={catalog.summaries}
          inWatchlist={watchlist.includes(currentRoute.id)}
          downloadsByKey={downloadsByKey}
          activeProgress={activeProgress}
          onToggleWatchlist={handleToggleWatchlist}
          onBack={goBack}
          onOpenWatch={openWatch}
          onSelectAnime={openDetail}
          onSelectGenre={handleOpenGenre}
          onRefreshVault={refreshVault}
          onToast={showToast}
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
          downloadsByKey={downloadsByKey}
          activeProgress={activeProgress}
          onToggleWatchlist={handleToggleWatchlist}
          onBack={goBack}
          onOpenDetail={openDetail}
          onRecordHistory={handleRecordHistory}
          onRefreshVault={refreshVault}
          onToast={showToast}
        />
        {toast ? <div className="app-toast">{toast}</div> : null}
      </div>
    );
  }

  const activeTab = currentRoute.tab;
  const hero = spotlightItems[spotlightIdx] || spotlightItems[0];

  return (
    <div className="app-shell">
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

      <main className="m-main">
        {availableUpdate?.updateAvailable && !showUpdateModal ? (
          <button
            type="button"
            className="update-top-banner"
            onClick={() => setShowUpdateModal(true)}
          >
            <RefreshIcon size={15} />
            <span>
              Update Available (v{availableUpdate.latestVersion}) — Tap to update inside app!
            </span>
          </button>
        ) : null}

        {/* === HOME TAB === */}
        {activeTab === "home" ? (
          <div className="tab-view">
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
                    <button
                      type="button"
                      className="btn-hero-play"
                      onClick={() => openWatch(hero.id, 0)}
                    >
                      <PlaySolidIcon size={16} /> Watch Live
                    </button>
                    <button
                      type="button"
                      className="btn-hero-detail"
                      onClick={() => openDetail(hero.id)}
                    >
                      Download &amp; Info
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
                <span className="section-sub">
                  {catalog.meta.totalTitles.toLocaleString()} titles
                </span>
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

            {/* Latest Releases */}
            <section className="home-section">
              <div className="section-row">
                <h2 className="section-heading">Latest Releases</h2>
                <button
                  type="button"
                  className="see-all-btn"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchCatFilter("ALL");
                    setGenreFilter("ALL");
                    setSortBy("latest");
                    navigateTab("search");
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
                  {(scheduleDays[scheduleDayIdx]?.[1] || [])
                    .slice(0, 8)
                    .map((entry, i) => (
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
                {liveItems.length} verified streams ·{" "}
                {catalog.meta.totalStreamEpisodes.toLocaleString()} episodes · Ad-Blocked HD Player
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

        {/* === PRIVATE IN-APP DOWNLOADS TAB (NETFLIX STYLE) === */}
        {activeTab === "downloads" ? (
          <div className="tab-view padded">
            <div className="tab-hero-head">
              <h1>My Downloads</h1>
              <p>
                {vaultItems.length} offline{" "}
                {vaultItems.length === 1 ? "video" : "videos"} ·{" "}
                {formatBytes(vaultTotalBytes)} in Private App Vault
              </p>
            </div>

            <div className="vault-banner">
              <LockIcon size={16} />
              <div>
                <strong>100% Private In-App Storage</strong>
                <span>
                  Videos stay locked inside NiniAnimeNox and never appear in your
                  phone Gallery. Watch offline anytime.
                </span>
              </div>
            </div>

            {activeDownloadsList.length > 0 ? (
              <section className="detail-section">
                <h2 className="section-heading">
                  Downloading Now ({activeDownloadsList.length})
                </h2>
                <div className="vault-list">
                  {activeDownloadsList.map((ev) => (
                    <div key={ev.key} className="vault-progress-card">
                      <div className="vault-prog-top">
                        <strong>
                          {ev.status === "preparing"
                            ? "Preparing stream..."
                            : `Saving privately (${ev.percent}%)`}
                        </strong>
                        <span>{ev.downloadedMb} MB</span>
                      </div>
                      <div className="vault-bar-track">
                        <div
                          className="vault-bar-fill"
                          style={{ width: `${Math.max(5, ev.percent)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {vaultItems.length === 0 ? (
              <div className="empty-vault-box">
                <div className="empty-vault-ico">
                  <DownloadIcon size={30} />
                </div>
                <h3>No Offline Downloads Yet</h3>
                <p>
                  Open any Anime, Movie, or Cartoon and tap the 1-click{" "}
                  <strong>Download</strong> button to save episodes privately
                  inside the app.
                </p>
                <button
                  type="button"
                  className="btn-hero-play"
                  style={{ width: "100%", marginTop: 8 }}
                  onClick={() => navigateTab("live")}
                >
                  Find Something to Download
                </button>
              </div>
            ) : (
              <>
                <div className="section-row" style={{ marginTop: 14 }}>
                  <h2 className="section-heading">
                    Saved Videos ({vaultItems.length})
                  </h2>
                  <button
                    type="button"
                    className="see-all-btn"
                    onClick={() => void handleClearVault()}
                  >
                    Clear All
                  </button>
                </div>
                <div className="vault-list">
                  {vaultItems.map((item) => (
                    <div key={item.key} className="vault-item-card">
                      <button
                        type="button"
                        className="vault-item-main"
                        onClick={() => void handlePlayVaultItem(item)}
                      >
                        <div className="vault-thumb">
                          <SafePoster
                            src={item.poster}
                            alt={item.title}
                            className="m-poster-img"
                          />
                          <span className="nf-ep-play-dot">
                            <PlaySolidIcon size={14} />
                          </span>
                        </div>
                        <div className="vault-item-info">
                          <strong>{item.title}</strong>
                          <span className="vault-item-sub">
                            {item.epLabel} · {item.quality}
                          </span>
                          <span className="vault-item-meta">
                            {formatBytes(item.sizeBytes)} · Offline Ready
                          </span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label="Delete offline video"
                        onClick={() => void handleDeleteVaultItem(item.key)}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        ) : null}

        {/* === SEARCH & BROWSE TAB === */}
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
                  ● Live Only
                </button>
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

              <div className="chip-scroll">
                <button
                  type="button"
                  className={`genre-chip${genreFilter === "ALL" ? " active" : ""}`}
                  onClick={() => {
                    setGenreFilter("ALL");
                    setSearchPage(1);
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
                      setSearchPage(1);
                    }}
                  >
                    {gName}
                  </button>
                ))}
              </div>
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

            <div className="search-count-bar">
              {searchResults.length.toLocaleString()} results
              {searchQuery ? ` for "${searchQuery}"` : ""}
            </div>

            {searchResults.length === 0 ? (
              <div className="empty-state">
                <p>No titles matched your filter.</p>
                <button
                  type="button"
                  className="mini-btn primary"
                  onClick={() => {
                    setSearchQuery("");
                    setSearchCatFilter("ALL");
                    setGenreFilter("ALL");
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
              <button
                type="button"
                className="p-stat-box"
                onClick={() => navigateTab("downloads")}
              >
                <strong>{vaultItems.length}</strong>
                <span>Downloads</span>
              </button>
              <div className="p-stat-box">
                <strong>{watchlistItems.length}</strong>
                <span>Saved</span>
              </div>
              <div className="p-stat-box">
                <strong>{history.length}</strong>
                <span>Watched</span>
              </div>
            </div>

            {history.length > 0 ? (
              <section className="home-section">
                <div className="section-row">
                  <h2 className="section-heading">
                    Recently Watched ({history.length})
                  </h2>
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
                        <SafePoster
                          src={h.poster}
                          alt={h.title}
                          className="m-poster-img"
                        />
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
                  <BookmarkIcon size={17} filled /> Saved Watchlist (
                  {watchlistItems.length})
                </h2>
              </div>
              {watchlistItems.length === 0 ? (
                <div className="empty-inline">
                  Tap Save to Watchlist on any Anime, Movie, or Cartoon to keep it
                  here.
                </div>
              ) : (
                <div className="cards-grid-3">
                  {watchlistItems.map((item) => (
                    <AnimeCard key={item.id} item={item} onSelect={openDetail} />
                  ))}
                </div>
              )}
            </section>

            {/* Live OTA Auto-Update Control Card */}
            <section className="update-profile-card">
              <div className="update-profile-info">
                <strong>App Updates (Auto-Sync)</strong>
                <span>
                  Installed: v{versionInfo.versionName} (Build #{versionInfo.otaVersion}) · Updates apply inside this app without re-installing APK
                </span>
              </div>
              <button
                type="button"
                className="btn-check-update"
                disabled={checkingUpdate}
                onClick={() => void handleManualUpdateCheck()}
              >
                <RefreshIcon size={15} />
                <span>
                  {checkingUpdate
                    ? "Checking..."
                    : availableUpdate?.updateAvailable
                    ? `Install v${availableUpdate.latestVersion}`
                    : "Check for Updates"}
                </span>
              </button>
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
              NiniAnimeNox Android App v{versionInfo.versionName} · Live OTA Self-Updater Active
            </div>
          </div>
        ) : null}
      </main>

      {/* Bottom Native Navigation Bar (Netflix Style: Home, Live, Downloads, Search, Profile) */}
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
          className={`bnav-item${activeTab === "downloads" ? " active" : ""}`}
          onClick={() => navigateTab("downloads")}
        >
          <span className="bnav-icon-wrap">
            <DownloadIcon size={21} />
            {vaultItems.length > 0 ? (
              <span className="bnav-badge">{vaultItems.length}</span>
            ) : null}
          </span>
          <span>Downloads</span>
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

      {showUpdateModal && availableUpdate?.updateAvailable ? (
        <UpdateModal
          update={availableUpdate}
          progress={otaProgress}
          applying={applyingUpdate}
          onApply={() => void handleApplyUpdate()}
          onDismiss={() => setShowUpdateModal(false)}
        />
      ) : null}

      {toast ? <div className="app-toast">{toast}</div> : null}
    </div>
  );
}
