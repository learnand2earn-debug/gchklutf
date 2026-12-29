import Link from "next/link";

export default function NotFound() {
  return (
    <main className="container page-body">
      <div className="not-found-box">
        <h1>404</h1>
        <p>The anime or page you are looking for could not be found.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link className="btn-primary" href="/">
            <span className="mater-icons">home</span>
            Back to Home
          </Link>
          <Link className="btn-secondary" href="/search">
            <span className="mater-icons">search</span>
            Browse Catalog
          </Link>
        </div>
      </div>
    </main>
  );
}
