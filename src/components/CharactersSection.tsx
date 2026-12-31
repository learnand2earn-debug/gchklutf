"use client";

import React, { useState } from "react";
import { SafeImage } from "@/components/SafeImage";
import { Icon } from "@/components/Icon";
import type { AnimeCharacter } from "@/types/anime";

interface CharactersSectionProps {
  chars: AnimeCharacter[];
}

const NO_IMG = "/assets/img/no_image.svg";

export function CharactersSection({ chars }: CharactersSectionProps) {
  const [expanded, setExpanded] = useState(false);

  if (!chars || chars.length === 0) return null;

  return (
    <section className="panel-box" id="d-chars-wrap">
      <div className="sec-head" style={{ marginBottom: 14 }}>
        <div className="sec-head-l">
          <span className="sec-bar" />
          <h2>Characters &amp; Voice Actors</h2>
        </div>
      </div>

      <div className={`char-grid${expanded ? " expanded" : ""}`} id="d-chars">
        {chars.map((c, idx) => (
          <div
            className={`char-row${idx >= 8 ? " char-extra" : ""}`}
            key={`${c.name}-${c.va || ""}-${idx}`}
          >
            <div className="char-l">
              <div className="char-ava">
                <SafeImage
                  loading="lazy"
                  decoding="async"
                  width={44}
                  height={44}
                  src={c.char_img || NO_IMG}
                  fallbackSrc={NO_IMG}
                  alt={c.name}
                />
              </div>
              <div style={{ minWidth: 0 }}>
                <h4 className="char-name clamp1">{c.name}</h4>
                <span className="char-role">{c.role || ""}</span>
              </div>
            </div>

            <div className="char-r">
              <div style={{ minWidth: 0 }}>
                <h4 className="char-name clamp1">{c.va || "-"}</h4>
                <span className="char-role">{c.lang || "Japanese"}</span>
              </div>
              <div className="char-ava">
                <SafeImage
                  loading="lazy"
                  decoding="async"
                  width={44}
                  height={44}
                  src={c.va_img || NO_IMG}
                  fallbackSrc={NO_IMG}
                  alt={c.va || ""}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {chars.length > 8 ? (
        <button
          className="char-toggle"
          id="d-chars-toggle"
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
        >
          <Icon name={expanded ? "expand_less" : "expand_more"} />
          {expanded ? "Show less" : `Show all ${chars.length} characters`}
        </button>
      ) : null}
    </section>
  );
}
