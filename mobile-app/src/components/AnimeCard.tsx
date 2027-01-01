import React from "react";
import type { MobileSummary } from "../types";
import { SafePoster } from "./SafePoster";
import { StarIcon } from "./Icons";

interface AnimeCardProps {
  item: MobileSummary;
  onSelect: (id: number) => void;
  compact?: boolean;
}

export const AnimeCard = React.memo(function AnimeCard({
  item,
  onSelect,
  compact = false,
}: AnimeCardProps) {
  const catLabel =
    item.type === "MOVIE" ? "MOVIE" : item.type === "Cartoon" ? "CARTOON" : "ANIME";

  return (
    <button
      type="button"
      className={`m-card${compact ? " m-card-compact" : ""}`}
      onClick={() => onSelect(item.id)}
    >
      <div className="m-card-poster">
        <SafePoster src={item.poster} alt={item.en || item.nt} className="m-poster-img" />
        <div className="m-card-badges-top">
          {item.watch ? <span className="badge-live">● LIVE</span> : null}
          <span className="badge-cat">{catLabel}</span>
        </div>
        <div className="m-card-badges-bottom">
          {item.score > 0 ? (
            <span className="badge-score">
              <StarIcon size={11} />
              {item.score.toFixed(1)}
            </span>
          ) : null}
          {item.dlCount > 0 ? (
            <span className="badge-dl">{item.dlCount} DL</span>
          ) : null}
        </div>
      </div>
      <div className="m-card-title">{item.en || item.nt}</div>
      <div className="m-card-sub">
        {item.premiered || item.status}
        {item.dubs && item.dubs.length > 1 ? ` · ${item.dubs.length} Dubs` : ""}
      </div>
    </button>
  );
});
