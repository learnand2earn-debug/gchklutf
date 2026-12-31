import type { Metadata } from "next";
import Link from "next/link";
import {
  ANIME_SUMMARIES,
  getFilterFacets,
  normSearchText,
} from "@/lib/catalog";
import {
  SITE_NAME,
  absUrl,
  buildBreadcrumbJsonLd,
  getCategoryLabel,
} from "@/lib/seo";
import { AnimeCard } from "@/components/AnimeCard";
import { SearchFilterSidebar } from "@/components/SearchCatalogClient";
import { Pagination } from "@/components/Pagination";
import { JsonLd } from "@/components/JsonLd";

const PER_PAGE = 24;

interface SearchQueryParams {
  q?: string;
  genre?: string;
  status?: string;
  type?: string;
  studio?: string;
  year?: string;
  orderby?: string;
  watch?: string;
  available?: string;
  page?: string;
}

interface SearchPageProps {
  searchParams: Promise<SearchQueryParams>;
}

function describeSearchView(sp: SearchQueryParams): {
  heading: string;
  title: string;
  description: string;
  canonical: string;
  indexable: boolean;
} {
  const q = (sp.q || "").trim();
  const genre = sp.genre || "";
  const status = sp.status || "";
  const type = sp.type || "";
  const studio = sp.studio || "";
  const year = sp.year || "";
  const watch = sp.watch === "1";
  const page = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const activeFilters = [q, genre, status, type, studio, year, watch ? "1" : ""].filter(Boolean).length;
  const indexable = !q && !studio && !year && page === 1 && activeFilters <= 1;

  if (watch && activeFilters === 1) {
    return {
      heading: "Watch Hindi Dubbed Anime Online Free (Live Streams)",
      title: "Watch Hindi Dubbed Anime Online Free HD — Live Streams",
      description: `Stream Hindi dubbed anime series online free in HD with multi-server playback and episode selector on ${SITE_NAME}.`,
      canonical: "/search?watch=1",
      indexable,
    };
  }
  if (type && activeFilters === 1) {
    const label = getCategoryLabel(type);
    if (type === "MOVIE") {
      return {
        heading: "Hindi Dubbed Anime & Animated Movies HD",
        title: "Watch & Download Hindi Dubbed Anime Movies HD",
        description: `Browse and download 1,150+ verified Hindi dubbed anime movies and animated feature films in 720p & 1080p HD on ${SITE_NAME}.`,
        canonical: "/search?type=MOVIE",
        indexable,
      };
    }
    if (type === "Cartoon") {
      return {
        heading: "Hindi Dubbed Classic & International Cartoons",
        title: "Watch & Download Hindi Dubbed Cartoons HD",
        description: `Explore 760+ classic and international Hindi dubbed cartoons in HD with verified watch and download links on ${SITE_NAME}.`,
        canonical: "/search?type=Cartoon",
        indexable,
      };
    }
    return {
      heading: "Hindi Dubbed Anime Series & Seasons",
      title: "Watch & Download Hindi Dubbed Anime Series HD",
      description: `Browse 3,200+ verified Hindi dubbed ${label} series with live online streaming and 720p/1080p download packs on ${SITE_NAME}.`,
      canonical: "/search?type=Hindi%20Dubbed%20Anime",
      indexable,
    };
  }
  if (genre && activeFilters === 1) {
    return {
      heading: `${genre} Hindi Dubbed Anime, Movies & Cartoons`,
      title: `Best ${genre} Hindi Dubbed Anime & Movies HD`,
      description: `Watch and download top ${genre} Hindi dubbed anime series, movies, and cartoons in HD on ${SITE_NAME}.`,
      canonical: `/search?genre=${encodeURIComponent(genre)}`,
      indexable,
    };
  }
  if (status && activeFilters === 1) {
    return {
      heading: `${status} Hindi Dubbed Anime & Movies`,
      title: `${status} Hindi Dubbed Anime & Movies HD`,
      description: `Browse all ${status.toLowerCase()} Hindi dubbed anime, movies, and cartoons with verified watch and download links on ${SITE_NAME}.`,
      canonical: `/search?status=${encodeURIComponent(status)}`,
      indexable,
    };
  }
  if (q) {
    return {
      heading: `Search Results for "${q}"`,
      title: `Search "${q}" — Hindi Dubbed Anime & Movies`,
      description: `Search results for ${q} across verified Hindi dubbed anime, movies, and cartoons on ${SITE_NAME}.`,
      canonical: "/search",
      indexable: false,
    };
  }
  return {
    heading: "Browse & Filter Hindi Dubbed Catalog",
    title: "Browse & Filter Hindi Dubbed Anime, Movies & Cartoons",
    description: `Search and filter 5,150+ verified Hindi dubbed Anime, Movies, and Cartoons by category, genre, status, studio, year, and Live Watch availability on ${SITE_NAME}.`,
    canonical: "/search",
    indexable: page === 1 && activeFilters === 0,
  };
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const sp = await searchParams;
  const view = describeSearchView(sp);
  return {
    title: view.title,
    description: view.description,
    alternates: { canonical: view.canonical },
    robots: view.indexable
      ? { index: true, follow: true }
      : { index: false, follow: true },
    openGraph: {
      title: view.title,
      description: view.description,
      url: absUrl(view.canonical),
    },
  };
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const sp = await searchParams;
  const view = describeSearchView(sp);
  const q = sp.q || "";
  const genre = sp.genre || "";
  const status = sp.status || "";
  const type = sp.type || "";
  const studio = sp.studio || "";
  const year = sp.year || "";
  const orderby = sp.orderby || "popular";
  const watch = sp.watch === "1";
  const available = sp.available === "1";
  const requestedPage = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const facets = getFilterFacets();
  const kq = q.trim().toLowerCase();

  const filtered = ANIME_SUMMARIES.filter((a) => {
    if (kq && !normSearchText(a).includes(kq)) return false;
    if (genre && !(a.genres || []).includes(genre)) return false;
    if (status && a.status !== status && !(a.statuses || []).includes(status)) {
      return false;
    }
    if (type && a.type !== type) return false;
    if (studio && !(a.studios || []).includes(studio)) return false;
    if (year && !`${a.premiered} ${a.date}`.includes(year)) return false;
    if (watch && !a.watch) return false;
    if (available && !a.watch && !(a.dlCount > 0)) return false;
    return true;
  });

  if (orderby === "date") {
    filtered.sort((x, y) => (y.date || "").localeCompare(x.date || ""));
  } else if (orderby === "score") {
    filtered.sort((x, y) => (y.score || 0) - (x.score || 0));
  } else if (orderby === "az") {
    filtered.sort((x, y) => (x.en || x.nt).localeCompare(y.en || y.nt));
  } else if (orderby === "za") {
    filtered.sort((x, y) => (y.en || y.nt).localeCompare(x.en || x.nt));
  } else {
    filtered.sort((x, y) => (y.viewsN || 0) - (x.viewsN || 0));
  }

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(requestedPage, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PER_PAGE,
    currentPage * PER_PAGE
  );

  const buildPageHref = (n: number) => {
    const u = new URLSearchParams();
    if (q) u.set("q", q);
    if (genre) u.set("genre", genre);
    if (status) u.set("status", status);
    if (type) u.set("type", type);
    if (studio) u.set("studio", studio);
    if (year) u.set("year", year);
    if (orderby && orderby !== "popular") u.set("orderby", orderby);
    if (watch) u.set("watch", "1");
    if (available) u.set("available", "1");
    if (n > 1) u.set("page", String(n));
    const qs = u.toString();
    return qs ? `/search?${qs}` : "/search";
  };

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: view.heading,
      description: view.description,
      url: absUrl(view.canonical),
    },
    buildBreadcrumbJsonLd([
      { name: "Home", url: "/" },
      { name: view.heading, url: view.canonical },
    ]),
  ];

  return (
    <main className="container page-body" id="main-content">
      <JsonLd data={jsonLd} />

      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>{view.heading}</li>
        </ol>
      </nav>

      <h1 className="page-title">{view.heading}</h1>

      <div className="search-flex">
        <SearchFilterSidebar
          facets={facets}
          initial={{
            q,
            genre,
            status,
            type,
            studio,
            year,
            orderby,
            watch,
            available,
          }}
        />

        <div>
          <div className="result-info" id="search-info">
            Showing {pageItems.length} of {filtered.length.toLocaleString("en-US")}{" "}
            titles (Page {currentPage} of {totalPages})
          </div>

          {pageItems.length > 0 ? (
            <div className="anime-grid-5" id="search-grid">
              {pageItems.map((anime) => (
                <AnimeCard key={anime.id} anime={anime} />
              ))}
            </div>
          ) : (
            <div className="no-results">No titles matched your filters.</div>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            buildHref={buildPageHref}
          />
        </div>
      </div>
    </main>
  );
}
