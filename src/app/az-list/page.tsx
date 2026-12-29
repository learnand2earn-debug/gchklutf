import type { Metadata } from "next";
import Link from "next/link";
import { ALPHABET, ANIME_SUMMARIES, letterOf } from "@/lib/catalog";
import { AnimeCard } from "@/components/AnimeCard";

export const metadata: Metadata = {
  title: "A-Z Index",
  description:
    "Complete A-Z alphabetical Hindi dubbed anime directory on NiniAnimeNox.",
};

const LETTER_OPTIONS: { key: string; label: string; href: string }[] = [
  { key: "All", label: "All", href: "/az-list" },
  { key: "other", label: "#", href: "/az-list?letter=other" },
  { key: "0-9", label: "0-9", href: "/az-list?letter=0-9" },
  ...ALPHABET.map((l) => ({ key: l, label: l, href: `/az-list?letter=${l}` })),
];

interface AzListPageProps {
  searchParams: Promise<{ letter?: string }>;
}

export default async function AzListPage({ searchParams }: AzListPageProps) {
  const sp = await searchParams;
  const letter = sp.letter || "All";

  const sorted = ANIME_SUMMARIES.slice().sort((x, y) =>
    (x.en || x.nt).localeCompare(y.en || y.nt)
  );
  const list =
    letter === "All" ? sorted : sorted.filter((a) => letterOf(a) === letter);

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
        {list.length} titles listed
      </div>

      {list.length > 0 ? (
        <div className="anime-grid" id="az-grid">
          {list.map((anime) => (
            <AnimeCard key={anime.id} anime={anime} />
          ))}
        </div>
      ) : (
        <div className="no-results">No anime found for this letter.</div>
      )}
    </main>
  );
}
