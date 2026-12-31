"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";

export interface SpotlightItem {
  id: number;
  nt: string;
  poster: string;
  watch: string;
  type: string;
  dur: string;
  score: number;
  status: string;
  synopsis: string;
  dlCount: number;
  aired: string;
  premiered: string;
}

interface SpotlightHeroProps {
  slides: SpotlightItem[];
}

export function SpotlightHero({ slides }: SpotlightHeroProps) {
  const [cur, setCur] = useState(0);

  const go = useCallback(
    (n: number) => {
      if (!slides.length) return;
      setCur(((n % slides.length) + slides.length) % slides.length);
    },
    [slides.length]
  );

  useEffect(() => {
    if (slides.length <= 1) return;
    const timer = setInterval(() => {
      setCur((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  if (!slides.length) return null;

  const a = slides[cur] || slides[0];

  return (
    <section className="hero-wrap" aria-label="Featured spotlight">
      <div className="hero-card">
        <div id="sp-stage">
          <div key={a.id} className="sp-slide on" data-i={cur}>
            <div className="sp-scrim" aria-hidden="true" />
            <div className="sp-grid">
              <div className="sp-left">
                <div className="sp-eyebrow">
                  Featured #{String(cur + 1).padStart(2, "0")} &middot; NiniAnimeNox
                </div>
                <h2 className="sp-title">
                  <Link href={`/anime/${a.id}`} prefetch={false}>{a.nt}</Link>
                </h2>
                <div className="sp-meta">
                  {a.watch ? (
                    <span className="sp-pill pill-live">
                      <span className="live-dot" />
                      Live Stream Available
                    </span>
                  ) : null}
                  <span className="sp-pill">
                    <Icon name="movie" />
                    {a.type}
                  </span>
                  {a.dur ? (
                    <span className="sp-pill">
                      <Icon name="schedule" />
                      {a.dur}
                    </span>
                  ) : null}
                  {a.score ? (
                    <span className="sp-pill pill-score">&#9733; {a.score}</span>
                  ) : null}
                  <span className="sp-pill">{a.status}</span>
                </div>
                <p className="sp-syn">{a.synopsis}</p>
                <div className="sp-actions">
                  {a.watch ? (
                    <Link className="btn-primary" href={a.watch} prefetch={false}>
                      <Icon name="play_circle" />
                      Watch Live Now
                    </Link>
                  ) : null}
                  {a.dlCount > 0 ? (
                    <Link
                      className={a.watch ? "btn-secondary" : "btn-primary"}
                      href={`/anime/${a.id}#downloads-panel`}
                      prefetch={false}
                    >
                      <Icon name="download" />
                      Downloads ({a.dlCount})
                    </Link>
                  ) : null}
                  <Link className="btn-secondary" href={`/anime/${a.id}`} prefetch={false}>
                    Details <Icon name="arrow_forward" />
                  </Link>
                </div>
              </div>
              <Link className="sp-poster-card" href={`/anime/${a.id}`} prefetch={false}>
                <SafeImage
                  src={a.poster}
                  alt={a.nt}
                  width={290}
                  height={435}
                  loading="eager"
                  decoding={cur === 0 ? "sync" : "async"}
                  fetchPriority={cur === 0 ? "high" : "auto"}
                />
                <div className="sp-poster-foot">
                  <span>{a.aired || a.premiered || a.status}</span>
                  <span className="dl-lbl">{a.dlCount || 0} Links</span>
                </div>
              </Link>
            </div>
          </div>
        </div>

        <div className="sp-controls">
          <div className="sp-dots" id="sp-dots" role="tablist" aria-label="Spotlight slides">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === cur}
                aria-label={`Slide ${i + 1}: ${s.nt}`}
                className={i === cur ? "on" : undefined}
                onClick={() => go(i)}
              />
            ))}
          </div>
          <div className="sp-arrows">
            <button
              id="sp-prev"
              type="button"
              aria-label="Previous slide"
              onClick={() => go(cur - 1)}
            >
              <Icon name="chevron_left" />
            </button>
            <button
              id="sp-next"
              type="button"
              aria-label="Next slide"
              onClick={() => go(cur + 1)}
            >
              <Icon name="chevron_right" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
