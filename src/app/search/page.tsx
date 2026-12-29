import type { Metadata } from "next";
import Link from "next/link";
import {
  ANIME_SUMMARIES,
  getFilterFacets,
  normSearchText,
} from "@/lib/catalog";
import { AnimeCard } from "@/components/AnimeCard";
import { SearchFilterSidebar } from "@/components/SearchCatalogClient";

export const metadata: Metadata = {
  title: "Browse & Filter",
  description:
    "Search and filter 370+ Hindi dubbed anime by keyword, genre, status, type, studio, year, and Live Watch availability.",
};

const PER_PAGE = 24;

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    status?: string;
    type?: string;
    studio?: string;
    year?: string;
    orderby?: string;
    watch?: string;
    page?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const sp = await searchParams;
  const q = sp.q || "";
  const genre = sp.genre || "";
  const status = sp.status || "";
  const type = sp.type || "";
  const studio = sp.studio || "";
  const year = sp.year || "";
  const orderby = sp.orderby || "popular";
  const watch = sp.watch === "1";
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
    u.set("page", String(n));
    return `/search?${u.toString()}`;
  };

  const middlePages: number[] = [];
  for (
    let i = Math.max(2, currentPage - 1);
    i <= Math.min(totalPages - 1, currentPage + 1);
    i++
  ) {
    middlePages.push(i);
  }

  return (
    <main className="container page-body">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>Browse &amp; Filter</li>
        </ol>
      </nav>

      <div className="search-flex">
        <SearchFilterSidebar
          facets={facets}
          initial={{ q, genre, status, type, studio, year, orderby, watch }}
        />

        <div>
          <div className="result-info" id="search-info">
            Showing {pageItems.length} of {filtered.length} anime (Page{" "}
            {currentPage} of {totalPages})
          </div>

          {pageItems.length > 0 ? (
            <div className="anime-grid-5" id="search-grid">
              {pageItems.map((anime) => (
                <AnimeCard key={anime.id} anime={anime} />
              ))}
            </div>
          ) : (
            <div className="no-results">No anime matched your filters.</div>
          )}

          {totalPages > 1 ? (
            <ul className="pagination" id="pagination">
              <li>
                {currentPage === 1 ? (
                  <span className="cur">1</span>
                ) : (
                  <Link href={buildPageHref(1)}>1</Link>
                )}
              </li>
              {currentPage > 2 ? (
                <li>
                  <span className="dots">&hellip;</span>
                </li>
              ) : null}
              {middlePages.map((p) => (
                <li key={p}>
                  {p === currentPage ? (
                    <span className="cur">{p}</span>
                  ) : (
                    <Link href={buildPageHref(p)}>{p}</Link>
                  )}
                </li>
              ))}
              {currentPage < totalPages - 1 ? (
                <li>
                  <span className="dots">&hellip;</span>
                </li>
              ) : null}
              <li>
                {currentPage === totalPages ? (
                  <span className="cur">{totalPages}</span>
                ) : (
                  <Link href={buildPageHref(totalPages)}>{totalPages}</Link>
                )}
              </li>
            </ul>
          ) : null}
        </div>
      </div>
    </main>
  );
}
