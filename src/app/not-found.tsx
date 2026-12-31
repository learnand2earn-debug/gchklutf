import Link from "next/link";
import { Icon } from "@/components/Icon";

export default function NotFound() {
  return (
    <main className="container page-body" id="main-content">
      <div className="not-found-box">
        <h1>404</h1>
        <p>The anime or page you are looking for could not be found.</p>
        <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
          <Link className="btn-primary" href="/">
            <Icon name="home" />
            Back to Home
          </Link>
          <Link className="btn-secondary" href="/search">
            <Icon name="search" />
            Browse Catalog
          </Link>
        </div>
      </div>
    </main>
  );
}
