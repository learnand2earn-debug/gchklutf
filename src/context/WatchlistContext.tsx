"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const WL_KEY = "ninianimenox_watchlist_v1";

interface UIContextValue {
  watchlist: number[];
  isSaved: (id: number) => boolean;
  toggleWatchlist: (id: number) => boolean;
  navOpen: boolean;
  wlOpen: boolean;
  toggleNav: () => void;
  toggleWl: () => void;
  closeDrawers: () => void;
}

const UIContext = createContext<UIContextValue | null>(null);

export function UIProvider({ children }: { children: React.ReactNode }) {
  const [watchlist, setWatchlist] = useState<number[]>([]);
  const [navOpen, setNavOpen] = useState(false);
  const [wlOpen, setWlOpen] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(WL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setWatchlist(parsed.filter((n): n is number => typeof n === "number"));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNavOpen(false);
        setWlOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const toggleWatchlist = useCallback((id: number) => {
    let added = false;
    setWatchlist((prev) => {
      const idx = prev.indexOf(id);
      let next: number[];
      if (idx === -1) {
        next = [id, ...prev];
        added = true;
      } else {
        next = prev.filter((item) => item !== id);
        added = false;
      }
      try {
        localStorage.setItem(WL_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    return added;
  }, []);

  const isSaved = useCallback((id: number) => watchlist.includes(id), [watchlist]);

  const toggleNav = useCallback(() => {
    setNavOpen((prev) => !prev);
    setWlOpen(false);
  }, []);

  const toggleWl = useCallback(() => {
    setWlOpen((prev) => !prev);
    setNavOpen(false);
  }, []);

  const closeDrawers = useCallback(() => {
    setNavOpen(false);
    setWlOpen(false);
  }, []);

  return (
    <UIContext.Provider
      value={{
        watchlist,
        isSaved,
        toggleWatchlist,
        navOpen,
        wlOpen,
        toggleNav,
        toggleWl,
        closeDrawers,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error("useUI must be used inside UIProvider");
  return ctx;
}
