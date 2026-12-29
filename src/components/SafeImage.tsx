"use client";

import React, { useEffect, useState } from "react";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallbackSrc?: string;
}

export function SafeImage({
  src,
  fallbackSrc = "/assets/img/fallback.webp",
  alt = "",
  ...rest
}: SafeImageProps) {
  const [currentSrc, setCurrentSrc] = useState<string>(
    typeof src === "string" && src ? src : fallbackSrc
  );

  useEffect(() => {
    setCurrentSrc(typeof src === "string" && src ? src : fallbackSrc);
  }, [src, fallbackSrc]);

  return (
    <img
      {...rest}
      src={currentSrc}
      alt={alt}
      onError={() => {
        if (currentSrc !== fallbackSrc) {
          setCurrentSrc(fallbackSrc);
        }
      }}
    />
  );
}
