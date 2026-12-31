import type { Metadata } from "next";
import React from "react";
import { UIProvider } from "@/context/WatchlistContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteDrawers } from "@/components/SiteDrawers";
import { SiteFooter } from "@/components/SiteFooter";
import {
  LIVE_WATCH_COUNT,
  PUBLIC_GENRES,
  TOTAL_ANIME_COUNT,
} from "@/lib/catalog";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime",
    template: "%s — NiniAnimeNox",
  },
  description:
    "Hindi Dubbed Anime & Cartoon Streaming & Download Hub — 13,000+ anime, movie and cartoon titles, 455 built-in watch streams with 7,900+ episodes, and 123,000+ verified download links, with A-Z index, advanced filter/search, release schedule, and saved watchlist.",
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
            genres={PUBLIC_GENRES}
          />
          {children}
          <SiteFooter />
        </UIProvider>
      </body>
    </html>
  );
}
