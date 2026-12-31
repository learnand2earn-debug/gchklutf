import type { Metadata, Viewport } from "next";
import React from "react";
import { UIProvider } from "@/context/WatchlistContext";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteDrawers } from "@/components/SiteDrawers";
import { SiteFooter } from "@/components/SiteFooter";
import { JsonLd } from "@/components/JsonLd";
import {
  ANIME_CATEGORY_COUNT,
  CARTOON_CATEGORY_COUNT,
  LIVE_WATCH_COUNT,
  MOVIES_CATEGORY_COUNT,
  PUBLIC_GENRES,
  TOTAL_ANIME_COUNT,
} from "@/lib/catalog";
import {
  CORE_KEYWORDS,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
  absUrl,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
} from "@/lib/seo";
import "./globals.css";

export const viewport: Viewport = {
  themeColor: "#0d0f14",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — ${SITE_TAGLINE}`,
    template: `%s — ${SITE_NAME}`,
  },
  description: `Watch live and download ${TOTAL_ANIME_COUNT.toLocaleString("en-US")}+ verified Hindi dubbed Anime, Movies, and classic Cartoons in 720p & 1080p HD on ${SITE_NAME} — featuring ${LIVE_WATCH_COUNT} live HD streaming series, A-Z index, smart filters, and daily 24h updates.`,
  keywords: CORE_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: "entertainment",
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": `${SITE_URL}/feed.xml`,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: `Stream ${LIVE_WATCH_COUNT}+ Hindi dubbed anime series online or download ${TOTAL_ANIME_COUNT.toLocaleString("en-US")}+ verified Anime, Movies & Cartoons in 720p/1080p HD.`,
    images: [
      {
        url: absUrl("/assets/posters/04192e20e5683bd8.webp"),
        width: 480,
        height: 720,
        alt: `${SITE_NAME} — Hindi Dubbed Anime, Movies & Cartoons`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — ${SITE_TAGLINE}`,
    description: `Watch & download ${TOTAL_ANIME_COUNT.toLocaleString("en-US")}+ verified Hindi dubbed Anime, Movies & Cartoons in HD.`,
    images: [absUrl("/assets/posters/04192e20e5683bd8.webp")],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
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
      <head>
        <link
          rel="preload"
          href="/assets/fonts/inter-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/assets/fonts/montserrat-latin.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to main content
        </a>
        <JsonLd data={[buildOrganizationJsonLd(), buildWebsiteJsonLd()]} />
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
