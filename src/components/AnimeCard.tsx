import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import type { AnimeSummary } from "@/types/anime";

interface AnimeCardProps {
  anime: AnimeSummary;
}

export function AnimeCard({ anime }: AnimeCardProps) {
  const statusClass = /ongoing/i.test(anime.status)
    ? "st-ongoing"
    : /completed/i.test(anime.status)
    ? "st-completed"
    : "";

  const href = `/anime/${anime.id}`;

  return (
    <article className="anime-card">
      <Link className="thumb" href={href}>
        <SafeImage loading="lazy" src={anime.poster} alt={anime.nt} />
        <span className="grad" />
        <div className="card-top-badges">
          {anime.watch ? (
            <span className="b-live">
              <i />
              LIVE
            </span>
          ) : null}
          {anime.dlCount ? <span className="b-dl">{anime.dlCount} DL</span> : null}
        </div>
        <div className="card-bot-badges">
          <span className={`b-status ${statusClass}`}>{anime.status}</span>
          {anime.dur ? <span className="b-dur">{anime.dur}</span> : null}
        </div>
        <span className="hover-play" aria-hidden="true">
          <span>
            <span className="mater-icons">play_arrow</span>
          </span>
        </span>
      </Link>
      <div className="info">
        <h3>
          <Link className="clamp2" href={href}>
            {anime.nt}
          </Link>
        </h3>
        <div className="sub">
          <span className="clamp1">{anime.type}</span>
          {anime.score ? (
            <span style={{ color: "#fbbf24", fontWeight: 600 }}>&#9733; {anime.score}</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
