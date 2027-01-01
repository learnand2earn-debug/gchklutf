import React, { useState } from "react";

interface SafePosterProps {
  src: string;
  alt: string;
  className?: string;
  loading?: "lazy" | "eager";
}

const FALLBACK = "./assets/img/fallback.webp";

export function SafePoster({
  src,
  alt,
  className,
  loading = "lazy",
}: SafePosterProps) {
  const [failed, setFailed] = useState(false);
  const resolved = !src || failed ? FALLBACK : src;

  return (
    <img
      src={resolved}
      alt={alt}
      className={className}
      loading={loading}
      decoding="async"
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
