import type { MetadataRoute } from "next";
import { ANIME_SUMMARIES, ALPHABET, PUBLIC_GENRES } from "@/lib/catalog";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/search?watch=1`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    {
      url: `${SITE_URL}/search?type=Hindi%20Dubbed%20Anime`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    { url: `${SITE_URL}/search?type=MOVIE`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/search?type=Cartoon`, lastModified: now, changeFrequency: "daily", priority: 0.95 },
    { url: `${SITE_URL}/search?orderby=date`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/search?status=Ongoing`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/search?status=Completed`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/search`, lastModified: now, changeFrequency: "daily", priority: 0.85 },
    { url: `${SITE_URL}/az-list`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];

  const genreRoutes: MetadataRoute.Sitemap = PUBLIC_GENRES.slice(0, 30).map((g) => ({
    url: `${SITE_URL}/search?genre=${encodeURIComponent(g)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const azRoutes: MetadataRoute.Sitemap = ALPHABET.map((l) => ({
    url: `${SITE_URL}/az-list?letter=${l}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const watchRoutes: MetadataRoute.Sitemap = [];
  const animeRoutes: MetadataRoute.Sitemap = [];

  for (const a of ANIME_SUMMARIES) {
    const parsedDate = a.date ? new Date(a.date) : now;
    const lastMod = Number.isNaN(parsedDate.getTime()) ? now : parsedDate;

    if (a.watch) {
      watchRoutes.push({
        url: `${SITE_URL}/watch/${a.id}`,
        lastModified: lastMod,
        changeFrequency: "weekly",
        priority: 0.9,
      });
    }
    animeRoutes.push({
      url: `${SITE_URL}/anime/${a.id}`,
      lastModified: lastMod,
      changeFrequency: "weekly",
      priority: a.watch ? 0.85 : 0.75,
    });
  }

  return [...staticRoutes, ...genreRoutes, ...azRoutes, ...watchRoutes, ...animeRoutes];
}
