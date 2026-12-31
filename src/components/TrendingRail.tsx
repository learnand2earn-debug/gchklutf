"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";
export interface TrendingItem {
  id: number;
  nt: string;
  poster: string;
  status: string;
  watch: string;
  dlCount: number;
}

interface TrendingRailProps {
  items: TrendingItem[];
}

export function TrendingRail({ items }: TrendingRailProps) {
  const stripRef = useRef<HTMLDivElement>(null);

  const scrollBy = (offset: number) => {
    stripRef.current?.scrollBy({ left: offset, behavior: "smooth" });
  };

  return (
    <section className="sec-block">
      <div className="sec-head">
        <div className="sec-head-l">
          <span className="sec-bar" />
          <h2>Trending on NiniAnimeNox</h2>
        </div>
        <div className="sec-actions">
          <button
            className="rail-btn"
            id="trend-prev"
            type="button"
            aria-label="Scroll left"
            onClick={() => scrollBy(-440)}
          >
            <Icon name="chevron_left" />
          </button>
          <button
            className="rail-btn"
            id="trend-next"
            type="button"
            aria-label="Scroll right"
            onClick={() => scrollBy(440)}
          >
            <Icon name="chevron_right" />
          </button>
        </div>
      </div>

      <div className="rail-strip" id="trend-strip" ref={stripRef}>
        {items.map((a, i) => (
          <Link key={a.id} className="rank-card" href={`/anime/${a.id}`} prefetch={false}>
            <div className="rank-thumb">
              {a.poster.startsWith("/") ? (
                <img
                  loading="lazy"
                  decoding="async"
                  width={196}
                  height={294}
                  src={a.poster}
                  alt={a.nt}
                />
              ) : (
                <SafeImage
                  loading="lazy"
                  decoding="async"
                  width={196}
                  height={294}
                  src={a.poster}
                  alt={a.nt}
                />
              )}
              <span className="rank-num">{String(i + 1).padStart(2, "0")}</span>
              {a.watch ? (
                <span
                  className="b-live"
                  style={{ position: "absolute", top: 8, right: 8 }}
                >
                  <i />
                  LIVE
                </span>
              ) : null}
            </div>
            <div className="rank-body">
              <div className="rank-title clamp2">{a.nt}</div>
              <div className="rank-meta">
                <span>{a.status}</span>
                <span>{a.dlCount || 0} DL</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
