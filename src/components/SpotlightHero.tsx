"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";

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
  }, [slides.length, cur]);

  if (!slides.length) return null;

  return (
    <section className="hero-wrap">
      <div className="hero-card">
        <div id="sp-stage">
          {slides.map((a, i) => (
            <div
              key={a.id}
              className={`sp-slide${i === cur ? " on" : ""}`}
              data-i={i}
              aria-hidden={i !== cur}
            >
              <div className="sp-backdrop">
                <SafeImage src={a.poster} alt="" />
              </div>
              <div className="sp-scrim" />
              <div className="sp-grid">
                <div className="sp-left">
                  <div className="sp-eyebrow">
                    Featured #{String(i + 1).padStart(2, "0")} &middot; NiniAnimeNox
                  </div>
                  <h2 className="sp-title">
                    <Link href={`/anime/${a.id}`}>{a.nt}</Link>
                  </h2>
                  <div className="sp-meta">
                    {a.watch ? (
                      <span className="sp-pill pill-live">
                        <span className="live-dot" />
                        Live Stream Available
                      </span>
                    ) : null}
                    <span className="sp-pill">
                      <span className="mater-icons">movie</span>
                      {a.type}
                    </span>
                    {a.dur ? (
                      <span className="sp-pill">
                        <span className="mater-icons">schedule</span>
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
                      <a
                        className="btn-primary"
                        href={a.watch}
                        target="_blank"
                        rel="nofollow noopener noreferrer"
                      >
                        <span className="mater-icons">play_circle</span>
                        Watch Live Now
                      </a>
                    ) : null}
                    <Link
                      className={a.watch ? "btn-secondary" : "btn-primary"}
                      href={`/anime/${a.id}#downloads-panel`}
                    >
                      <span className="mater-icons">download</span>
                      Downloads ({a.dlCount || 0})
                    </Link>
                    <Link className="btn-secondary" href={`/anime/${a.id}`}>
                      Details <span className="mater-icons">arrow_forward</span>
                    </Link>
                  </div>
                </div>
                <Link className="sp-poster-card" href={`/anime/${a.id}`}>
                  <SafeImage src={a.poster} alt={a.nt} />
                  <div className="sp-poster-foot">
                    <span>{a.aired || a.premiered || a.status}</span>
                    <span className="dl-lbl">{a.dlCount || 0} Links</span>
                  </div>
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="sp-controls">
          <div className="sp-dots" id="sp-dots">
            {slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}`}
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
              <span className="mater-icons">chevron_left</span>
            </button>
            <button
              id="sp-next"
              type="button"
              aria-label="Next slide"
              onClick={() => go(cur + 1)}
            >
              <span className="mater-icons">chevron_right</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
