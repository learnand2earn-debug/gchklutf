"use client";

import React, { useEffect, useRef, useState } from "react";

interface SynopsisExpanderProps {
  synopsis: string;
}

export function SynopsisExpander({ synopsis }: SynopsisExpanderProps) {
  const [expanded, setExpanded] = useState(false);
  const [canExpand, setCanExpand] = useState(false);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = textRef.current;
    if (!el) return;
    const check = () => {
      if (!expanded) {
        setCanExpand(el.scrollHeight > el.clientHeight + 2);
      }
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [synopsis, expanded]);

  if (!synopsis) return null;

  return (
    <div className="hero-syn" id="d-syn">
      <div ref={textRef} className={`inner${expanded ? "" : " clamp3"}`}>
        {synopsis}
      </div>
      {canExpand || expanded ? (
        <button
          className="showmore"
          id="d-showmore"
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? "Show less" : "Show more"}
        </button>
      ) : null}
    </div>
  );
}
