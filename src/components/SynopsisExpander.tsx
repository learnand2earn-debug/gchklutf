"use client";

import React, { useState } from "react";

interface SynopsisExpanderProps {
  synopsis: string;
}

export function SynopsisExpander({ synopsis }: SynopsisExpanderProps) {
  const [expanded, setExpanded] = useState(false);

  if (!synopsis) return null;

  return (
    <div className="hero-syn" id="d-syn">
      <div className={`inner${expanded ? "" : " clamp3"}`}>{synopsis}</div>
      <button
        className="showmore"
        id="d-showmore"
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
      >
        {expanded ? "Show less" : "Show more"}
      </button>
    </div>
  );
}
