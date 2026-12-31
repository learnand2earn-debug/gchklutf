"use client";

import React from "react";
import { useUI } from "@/context/WatchlistContext";
import { Icon } from "@/components/Icon";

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
      <Icon name={saved ? "bookmark" : "bookmark_border"} />
      {saved ? "Saved in Watchlist" : "Save to Watchlist"}
    </button>
  );
}
