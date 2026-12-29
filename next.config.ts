import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/index.html",
        destination: "/",
        permanent: true,
      },
      {
        source: "/search.html",
        destination: "/search",
        permanent: true,
      },
      {
        source: "/az-list.html",
        destination: "/az-list",
        permanent: true,
      },
      {
        source: "/anime.html",
        destination: "/anime",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
