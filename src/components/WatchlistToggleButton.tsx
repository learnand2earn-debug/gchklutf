"use client";

import React from "react";
import { useUI } from "@/context/WatchlistContext";

interface WatchlistToggleButtonProps {
  animeId: number;
}

export function WatchlistToggleButton({ animeId }: WatchlistToggleButtonProps) {
  const { isSaved, toggleWatchlist } = useUI();
  const saved = isSaved(animeId);

  return (
    <button
      className={`btn-secondary btn-wl-toggle${saved ? " saved" : ""}`}
      id="d-wl-btn"
      type="button"
      onClick={() => toggleWatchlist(animeId)}
    >
      <span className="mater-icons">{saved ? "bookmark" : "bookmark_border"}</span>
      {saved ? "Saved in Watchlist" : "Save to Watchlist"}
    </button>
  );
}
