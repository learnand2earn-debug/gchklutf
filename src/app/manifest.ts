import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NiniAnimeNox — Hindi Dubbed Anime, Movies & Cartoons",
    short_name: "NiniAnimeNox",
    description:
      "Watch live and download Hindi dubbed Anime, Movies, and classic Cartoons in HD on NiniAnimeNox.",
    start_url: "/",
    display: "standalone",
    background_color: "#0d0f14",
    theme_color: "#0d0f14",
    icons: [
      {
        src: "/assets/img/favicon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
