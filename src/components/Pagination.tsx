import Link from "next/link";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  buildHref: (page: number) => string;
}

export function Pagination({
  currentPage,
  totalPages,
  buildHref,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const middlePages: number[] = [];
  for (
    let i = Math.max(2, currentPage - 1);
    i <= Math.min(totalPages - 1, currentPage + 1);
    i++
  ) {
    middlePages.push(i);
  }

  return (
    <ul className="pagination" id="pagination">
      <li>
        {currentPage === 1 ? (
          <span className="cur">1</span>
        ) : (
          <Link href={buildHref(1)}>1</Link>
        )}
      </li>
      {currentPage > 3 ? (
        <li>
          <span className="dots">&hellip;</span>
        </li>
      ) : null}
      {middlePages.map((p) => (
        <li key={p}>
          {p === currentPage ? (
            <span className="cur">{p}</span>
          ) : (
            <Link href={buildHref(p)}>{p}</Link>
          )}
        </li>
      ))}
      {currentPage < totalPages - 2 ? (
        <li>
          <span className="dots">&hellip;</span>
        </li>
      ) : null}
      <li>
        {currentPage === totalPages ? (
          <span className="cur">{totalPages}</span>
        ) : (
          <Link href={buildHref(totalPages)}>{totalPages}</Link>
        )}
      </li>
    </ul>
  );
}
