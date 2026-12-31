"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { DownloadPack } from "@/types/anime";

interface DownloadsSectionProps {
  downloads: DownloadPack[];
  dlCount: number;
}

export function DownloadsSection({ downloads, dlCount }: DownloadsSectionProps) {
  const [filter, setFilter] = useState("");

  const nonEmptyPacks = useMemo(
    () =>
      (downloads || [])
        .map((pack) => ({
          label: pack.label || "Download Pack",
          links: (pack.links || []).filter((l) => Boolean(l && l.url)),
        }))
        .filter((pack) => pack.links.length > 0),
    [downloads]
  );

  const totalLinks = useMemo(
    () => nonEmptyPacks.reduce((sum, p) => sum + p.links.length, 0) || dlCount || 0,
    [nonEmptyPacks, dlCount]
  );

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return nonEmptyPacks;
    return nonEmptyPacks.filter(
      (d) =>
        d.label.toLowerCase().includes(needle) ||
        d.links.some((l) => (l.text || "").toLowerCase().includes(needle))
    );
  }, [nonEmptyPacks, filter]);

  if (nonEmptyPacks.length === 0) return null;

  return (
    <section className="panel-box" id="downloads-panel">
      <div className="dl-head">
        <div className="dl-head-l">
          <span className="sec-bar" />
          <h2>Download Links</h2>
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
            placeholder="Filter episode or quality..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        ) : null}
      </div>

      <div id="d-downloads">
        {filtered.length > 0 ? (
          filtered.map((pack, idx) => (
            <div className="dl-row" key={`${pack.label}-${idx}`}>
              <div className="dl-label">{pack.label}</div>
              <div className="dl-links">
                {pack.links.map((l, lIdx) =>
                  l.internal ? (
                    <Link
                      key={`${l.url}-${lIdx}`}
                      className="dl-btn dl-internal"
                      href={l.url}
                    >
                      <span className="mater-icons">open_in_new</span>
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
                      <span className="mater-icons">download</span>
                      {l.text || "Download"}
                    </a>
                  )
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="no-results">No download pack matched your search.</div>
        )}
      </div>
    </section>
  );
}
