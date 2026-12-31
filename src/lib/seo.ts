import type { AnimeItem, AnimeStream, AnimeSummary } from "@/types/anime";

export const SITE_NAME = "NiniAnimeNox";
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://ninianimenox.com"
).replace(/\/+$/, "");

export const SITE_TAGLINE =
  "Watch Live & Download Hindi Dubbed Anime, Movies & Cartoons in HD";

export const CORE_KEYWORDS: string[] = [
  "Hindi dubbed anime",
  "watch Hindi dubbed anime online free HD",
  "Hindi dubbed anime download 720p 1080p",
  "Hindi dubbed anime movies",
  "Hindi dubbed cartoons online",
  "best Hindi dubbed anime website",
  "multi audio anime Hindi download",
  "latest Hindi dubbed anime episodes",
  "anime movies in Hindi dubbed",
  "classic cartoons Hindi dubbed",
  "NiniAnimeNox",
  "Hindi anime streaming hub",
  "Hindi dubbed action anime",
  "Hindi dubbed isekai anime",
  "A-Z Hindi dubbed anime list",
];

export function absUrl(pathOrUrl: string): string {
  if (!pathOrUrl) return SITE_URL;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`}`;
}

export function cleanMetaText(text: string, maxLen = 158): string {
  const cleaned = (text || "").replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export function getCategoryLabel(type?: string): string {
  if (type === "MOVIE") return "Movies";
  if (type === "Cartoon") return "Cartoon";
  return "Anime";
}

export function getCategoryHref(type?: string): string {
  if (type === "MOVIE") return "/search?type=MOVIE";
  if (type === "Cartoon") return "/search?type=Cartoon";
  return "/search?type=Hindi%20Dubbed%20Anime";
}

export function buildOrganizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: absUrl("/assets/img/logo.svg"),
      width: 264,
      height: 48,
    },
    description:
      "NiniAnimeNox is a curated Hindi dubbed Anime, Movies, and Cartoons streaming and multi-quality HD download hub.",
  };
}

export function buildWebsiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    inLanguage: ["en", "hi"],
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function buildBreadcrumbJsonLd(items: { name: string; url: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absUrl(item.url),
    })),
  };
}

export interface FaqItem {
  question: string;
  answer: string;
}

export function getHomeFaqs(counts: {
  total: number;
  anime: number;
  movies: number;
  cartoon: number;
  streams: number;
  downloads: number;
}): FaqItem[] {
  return [
    {
      question: "What is NiniAnimeNox and what can I watch here?",
      answer: `NiniAnimeNox is a Hindi dubbed entertainment hub featuring ${counts.total.toLocaleString("en-US")} verified titles across three dedicated categories: ${counts.anime.toLocaleString("en-US")} Hindi dubbed Anime series, ${counts.movies.toLocaleString("en-US")} full HD Anime & Animated Movies, and ${counts.cartoon.toLocaleString("en-US")} classic & international Cartoons. Every listed title includes either instant online streaming or verified HD download links.`,
    },
    {
      question: "How do I watch Hindi dubbed anime online on NiniAnimeNox?",
      answer: `Open the Live Watch section or click any title marked with a LIVE badge to launch the built-in NiniAnimeNox video player. We host ${counts.streams.toLocaleString("en-US")} live-verified streaming series with multi-server switching, episode search, and Next/Previous episode controls.`,
    },
    {
      question: "Are Hindi dubbed anime download links available in 720p and 1080p?",
      answer: `Yes. Every anime and movie detail page includes a filterable Download Center with ${counts.downloads.toLocaleString("en-US")}+ verified multi-quality links (480p, 720p, and 1080p) checked automatically to remove broken or dead mirrors.`,
    },
    {
      question: "How can I browse Movies, Anime, and Cartoons separately?",
      answer:
        "Use the Browse Categories section on the homepage or the top navigation bar to jump directly into Anime, Movies, or Cartoon, or combine Genre, Status, Year, Studio, and Live Watch filters on the Browse & Filter page.",
    },
    {
      question: "How often are new Hindi dubbed episodes and movies added?",
      answer:
        "New Hindi dubbed episodes, movies, and cartoon releases are automatically checked and synced every 24 hours, with links verified and matched posters prepared before appearing in Latest Releases.",
    },
  ];
}

export function buildFaqJsonLd(faqs: FaqItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };
}

export function buildHomeItemListJsonLd(items: AnimeSummary[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Trending Hindi Dubbed Anime, Movies & Cartoons",
    itemListElement: items.slice(0, 12).map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: absUrl(`/anime/${item.id}`),
      name: item.nt,
      image: absUrl(item.poster),
    })),
  };
}

export function buildAnimeFaqs(anime: AnimeItem): FaqItem[] {
  const title = anime.en || anime.nt;
  const cat = getCategoryLabel(anime.type);
  const faqs: FaqItem[] = [
    {
      question: `Where can I watch or download ${title} in Hindi dubbed?`,
      answer: anime.watch
        ? `You can stream ${title} directly on NiniAnimeNox via our built-in Live Watch player${anime.dlCount ? ` or choose from ${anime.dlCount} verified HD download links on this page` : ""}.`
        : `${title} is available on NiniAnimeNox with ${anime.dlCount || 0} verified Hindi dubbed download links in multiple video qualities.`,
    },
    {
      question: `What category, status, and genres does ${title} belong to?`,
      answer: `${title} is listed under ${cat} with status "${anime.status || "Completed"}"${anime.genres?.length ? ` in genres: ${anime.genres.slice(0, 6).join(", ")}` : ""}${anime.premiered ? ` (Premiered: ${anime.premiered})` : ""}.`,
    },
  ];
  if (anime.score && anime.score > 0) {
    faqs.push({
      question: `What is the rating of ${title}?`,
      answer: `${title} has a community score of ${anime.score} out of 10 on NiniAnimeNox${anime.dur ? ` with a typical runtime of ${anime.dur}` : ""}.`,
    });
  }
  return faqs;
}

export function buildAnimeJsonLd(anime: AnimeItem) {
  const isMovie = anime.type === "MOVIE" || anime.status === "Movie";
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": isMovie ? "Movie" : "TVSeries",
    "@id": absUrl(`/anime/${anime.id}#entity`),
    url: absUrl(`/anime/${anime.id}`),
    name: anime.nt,
    alternateName: anime.en && anime.en !== anime.nt ? anime.en : undefined,
    image: absUrl(anime.poster),
    description: cleanMetaText(anime.synopsis || `${anime.nt} Hindi dubbed HD on NiniAnimeNox`, 300),
    inLanguage: "hi",
    genre: anime.genres?.length ? anime.genres : undefined,
    datePublished: anime.premiered || anime.date?.slice(0, 10) || undefined,
    numberOfEpisodes: !isMovie && anime.eps ? anime.eps : undefined,
    aggregateRating:
      anime.score && anime.score > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: anime.score,
            bestRating: 10,
            worstRating: 1,
            ratingCount: Math.max(25, Math.min(5000, Math.round((anime.viewsN || 500) / 20))),
          }
        : undefined,
    potentialAction: anime.watch
      ? {
          "@type": "WatchAction",
          target: absUrl(anime.watch),
        }
      : undefined,
  };
  return schema;
}

export function buildWatchJsonLd(anime: AnimeItem, stream: AnimeStream) {
  const displayTitle = stream.title || anime.en || anime.nt;
  const firstEmbed = stream.episodes?.[0]?.servers?.[0]?.url;
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: `Watch ${displayTitle} Online in Hindi Dubbed HD`,
    description: cleanMetaText(
      anime.synopsis ||
        `Stream ${displayTitle} (${stream.episodes.length} episodes) online in Hindi dubbed HD on NiniAnimeNox.`,
      240
    ),
    thumbnailUrl: [absUrl(anime.poster)],
    uploadDate: anime.date || anime.modified || "2026-01-01T00:00:00Z",
    inLanguage: "hi",
    embedUrl: firstEmbed || absUrl(`/watch/${anime.id}`),
    contentUrl: absUrl(`/watch/${anime.id}`),
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}
