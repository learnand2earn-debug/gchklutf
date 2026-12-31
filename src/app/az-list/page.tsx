import type { Metadata } from "next";
import Link from "next/link";
import { ALPHABET, ANIME_SUMMARIES, letterOf } from "@/lib/catalog";
import { AnimeCard } from "@/components/AnimeCard";
import { Pagination } from "@/components/Pagination";

export const metadata: Metadata = {
  title: "A-Z Index",
  description:
    "Complete A-Z alphabetical Hindi dubbed anime directory on NiniAnimeNox.",
};

const PER_PAGE = 36;

const LETTER_OPTIONS: { key: string; label: string; href: string }[] = [
  { key: "All", label: "All", href: "/az-list" },
  { key: "other", label: "#", href: "/az-list?letter=other" },
  { key: "0-9", label: "0-9", href: "/az-list?letter=0-9" },
  ...ALPHABET.map((l) => ({ key: l, label: l, href: `/az-list?letter=${l}` })),
];

const SORTED_SUMMARIES = ANIME_SUMMARIES.slice().sort((x, y) =>
  (x.en || x.nt).localeCompare(y.en || y.nt)
);

interface AzListPageProps {
  searchParams: Promise<{ letter?: string; page?: string }>;
}

export default async function AzListPage({ searchParams }: AzListPageProps) {
  const sp = await searchParams;
  const letter = sp.letter || "All";
  const requestedPage = Math.max(1, parseInt(sp.page || "1", 10) || 1);

  const list =
    letter === "All"
      ? SORTED_SUMMARIES
      : SORTED_SUMMARIES.filter((a) => letterOf(a) === letter);

  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const currentPage = Math.min(requestedPage, totalPages);
  const startIdx = (currentPage - 1) * PER_PAGE;
  const pageItems = list.slice(startIdx, startIdx + PER_PAGE);

  const buildPageHref = (n: number) => {
    const u = new URLSearchParams();
    if (letter && letter !== "All") u.set("letter", letter);
    if (n > 1) u.set("page", String(n));
    const qs = u.toString();
    return qs ? `/az-list?${qs}` : "/az-list";
  };

  return (
    <main className="container page-body">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>
          <li>A-Z Index</li>
        </ol>
      </nav>
      <h1 className="page-title">A-Z Hindi Dubbed Anime Directory</h1>

      <div className="letters">
        <ul>
          {LETTER_OPTIONS.map((opt) => (
            <li key={opt.key}>
              {opt.key === letter ? (
                <span className="cur">{opt.label}</span>
              ) : (
                <Link href={opt.href}>{opt.label}</Link>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="result-info" id="az-count">
        Showing {pageItems.length} of {list.length.toLocaleString("en-US")}{" "}
        titles (Page {currentPage} of {totalPages})
      </div>

      {pageItems.length > 0 ? (
        <div className="anime-grid" id="az-grid">
          {pageItems.map((anime) => (
            <AnimeCard key={anime.id} anime={anime} />
          ))}
        </div>
      ) : (
        <div className="no-results">No anime found for this letter.</div>
      )}

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        buildHref={buildPageHref}
      />
    </main>
  );
}
