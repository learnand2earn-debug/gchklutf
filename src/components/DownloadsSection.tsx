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

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    if (!needle) return downloads;
    return downloads.filter((d) =>
      (d.label || "").toLowerCase().includes(needle)
    );
  }, [downloads, filter]);

  if (!downloads || downloads.length === 0) return null;

  return (
    <section className="panel-box" id="downloads-panel">
      <div className="dl-head">
        <div className="dl-head-l">
          <span className="sec-bar" />
          <h2>Download Links</h2>
          <span className="dl-badge-cnt" id="d-dl-count">
            {dlCount || 0} links
          </span>
        </div>
        {downloads.length > 5 ? (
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
          filtered.map((pack, idx) => {
            const validLinks = (pack.links || []).filter((l) => Boolean(l.url));
            return (
              <div className="dl-row" key={`${pack.label || "pack"}-${idx}`}>
                <div className="dl-label">{pack.label || "Download Pack"}</div>
                {validLinks.length > 0 ? (
                  <div className="dl-links">
                    {validLinks.map((l, lIdx) =>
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
                ) : null}
              </div>
            );
          })
        ) : (
          <div className="no-results">No download pack matched your search.</div>
        )}
      </div>
    </section>
  );
}
