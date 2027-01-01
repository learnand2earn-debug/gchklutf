"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import type { DownloadPack } from "@/types/anime";

interface DownloadsSectionProps {
  downloads: DownloadPack[];
  dlCount: number;
}

const QUALITY_FILTERS = ["All", "360p", "480p", "720p", "1080p"] as const;

export function DownloadsSection({ downloads, dlCount }: DownloadsSectionProps) {
  const [filter, setFilter] = useState("");
  const [selectedDub, setSelectedDub] = useState("All");
  const [selectedQuality, setSelectedQuality] = useState<string>("All");

  const nonEmptyPacks = useMemo(
    () =>
      (downloads || [])
        .map((pack) => ({
          label: pack.label || "Download Pack",
          dub: pack.dub || "Official Hindi Dub",
          season: pack.season || "",
          links: (pack.links || []).filter((l) => Boolean(l && l.url)),
        }))
        .filter((pack) => pack.links.length > 0),
    [downloads]
  );

  // Build unique Dub Company / Audio Edition tabs when multiple dubs exist
  const dubTabs = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of nonEmptyPacks) {
      counts.set(p.dub, (counts.get(p.dub) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [nonEmptyPacks]);

  const totalLinks = useMemo(
    () => nonEmptyPacks.reduce((sum, p) => sum + p.links.length, 0) || dlCount || 0,
    [nonEmptyPacks, dlCount]
  );

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    const qNeedle = selectedQuality === "All" ? "" : selectedQuality.toLowerCase();

    return nonEmptyPacks.filter((d) => {
      if (selectedDub !== "All" && d.dub !== selectedDub) return false;
      if (qNeedle) {
        const hasQ =
          d.label.toLowerCase().includes(qNeedle) ||
          d.links.some((l) => (l.text || "").toLowerCase().includes(qNeedle));
        if (!hasQ) return false;
      }
      if (!needle) return true;
      return (
        d.label.toLowerCase().includes(needle) ||
        d.dub.toLowerCase().includes(needle) ||
        d.links.some((l) => (l.text || "").toLowerCase().includes(needle))
      );
    });
  }, [nonEmptyPacks, filter, selectedDub, selectedQuality]);

  if (nonEmptyPacks.length === 0) return null;

  return (
    <section className="panel-box" id="downloads-panel">
      <div className="dl-head">
        <div className="dl-head-l">
          <span className="sec-bar" />
          <h2>Download Links &amp; Dubs</h2>
          <span className="dl-badge-cnt" id="d-dl-count">
            {totalLinks} {totalLinks === 1 ? "link" : "links"}
          </span>
        </div>
        {nonEmptyPacks.length > 5 ? (
          <input
            className="dl-filter"
            id="d-dl-filter"
            type="text"
            aria-label="Filter download packs"
            placeholder="Filter season, episode, or quality..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        ) : null}
      </div>

      {dubTabs.length > 1 ? (
        <div className="dub-tabs" role="tablist" aria-label="Dubbing companies and audio editions">
          <button
            type="button"
            role="tab"
            aria-selected={selectedDub === "All"}
            className={`dub-tab${selectedDub === "All" ? " active" : ""}`}
            onClick={() => setSelectedDub("All")}
          >
            All Dubs ({nonEmptyPacks.length})
          </button>
          {dubTabs.map(([dubName, cnt]) => (
            <button
              key={dubName}
              type="button"
              role="tab"
              aria-selected={selectedDub === dubName}
              className={`dub-tab${selectedDub === dubName ? " active" : ""}`}
              onClick={() => setSelectedDub(dubName)}
            >
              {dubName} ({cnt})
            </button>
          ))}
        </div>
      ) : null}

      <div className="dl-qual-row" aria-label="Filter by video quality">
        <span className="dl-qual-lbl">Quality:</span>
        {QUALITY_FILTERS.map((q) => (
          <button
            key={q}
            type="button"
            className={`dl-qual-chip${selectedQuality === q ? " active" : ""}`}
            onClick={() => setSelectedQuality(q)}
          >
            {q}
          </button>
        ))}
      </div>

      <div id="d-downloads">
        {filtered.length > 0 ? (
          filtered.map((pack, idx) => (
            <div className="dl-row" key={`${pack.label}-${idx}`}>
              <div className="dl-label-wrap">
                <div className="dl-label">{pack.label}</div>
                {dubTabs.length > 1 ? (
                  <span className="dl-dub-tag">{pack.dub}</span>
                ) : null}
              </div>
              <div className="dl-links">
                {pack.links.map((l, lIdx) =>
                  l.internal ? (
                    <Link
                      key={`${l.url}-${lIdx}`}
                      className="dl-btn dl-internal"
                      href={l.url}
                    >
                      <Icon name="open_in_new" />
                      {l.text || "Open"}
                    </Link>
                  ) : (
                    <a
                      key={`${l.url}-${lIdx}`}
                      className="dl-btn"
                      href={l.url}
                      target="_blank"
                      rel="nofollow noopener noreferrer"
                    >
                      <Icon name="download" />
                      {l.text || "Download"}
                    </a>
                  )
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="no-results">
            No download pack matched this filter. Try switching Quality to &ldquo;All&rdquo;.
          </div>
        )}
      </div>
    </section>
  );
}
