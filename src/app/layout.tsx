import type { Metadata } from "next";
import React from "react";
import { UIProvider } from "@/context/WatchlistContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteDrawers } from "@/components/SiteDrawers";
import { SiteFooter } from "@/components/SiteFooter";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NiniAnimeNox — Watch Live & Download Hindi Dubbed Anime",
    template: "%s — NiniAnimeNox",
  },
  description:
    "Hindi Dubbed Anime Streaming & Download Hub — 370 anime titles, 180+ built-in live watch streams with 3,100+ episodes, and 1,570+ download links with local posters, A-Z index, advanced filter/search, release schedule, and saved watchlist.",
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
          <SiteHeader />
          <SiteDrawers />
          {children}
          <SiteFooter />
        </UIProvider>
      </body>
    </html>
  );
}
