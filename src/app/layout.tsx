import type { Metadata } from "next";
import React from "react";
import { UIProvider } from "@/context/WatchlistContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteDrawers } from "@/components/SiteDrawers";
import { SiteFooter } from "@/components/SiteFooter";
import {
  ANIME_CATEGORY_COUNT,
  CARTOON_CATEGORY_COUNT,
  LIVE_WATCH_COUNT,
  MOVIES_CATEGORY_COUNT,
  PUBLIC_GENRES,
  TOTAL_ANIME_COUNT,
} from "@/lib/catalog";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime, Movies & Cartoons",
    template: "%s — NiniAnimeNox",
  },
  description:
    "Hindi Dubbed Anime, Movies & Cartoons Streaming & Download Hub — 5,200+ verified watch & download titles, 320+ built-in HD streams with 7,600+ episodes, and 121,000+ working download links, with Categories, A-Z index, advanced filters, and saved watchlist.",
  icons: {
    icon: "/assets/img/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <UIProvider>
          <SiteHeader totalCount={TOTAL_ANIME_COUNT} />
          <SiteDrawers
            totalCount={TOTAL_ANIME_COUNT}
            liveWatchCount={LIVE_WATCH_COUNT}
            animeCount={ANIME_CATEGORY_COUNT}
            moviesCount={MOVIES_CATEGORY_COUNT}
            cartoonCount={CARTOON_CATEGORY_COUNT}
            genres={PUBLIC_GENRES}
          />
          {children}
          <SiteFooter />
        </UIProvider>
      </body>
    </html>
  );
}
