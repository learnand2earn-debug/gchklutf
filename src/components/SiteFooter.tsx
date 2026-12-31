import Link from "next/link";
import { ALPHABET, LIVE_WATCH_COUNT } from "@/lib/catalog";

export function SiteFooter() {
  return (
    <footer id="site-footer">
      <div className="f-in">
        <div className="f-grid">
          <div className="f-brand">
            <Link href="/">
              <img src="/assets/img/logo.svg" alt="NiniAnimeNox" width={209} height={38} />
            </Link>
            <p>
              NiniAnimeNox is your curated Hindi dubbed anime directory for live
              online streaming links and fast multi-quality downloads.
            </p>
          </div>
          <div className="f-col">
            <h3>Explore</h3>
            <ul>
              <li>
                <Link href="/" prefetch={false}>Home</Link>
              </li>
              <li>
                <Link href="/search?watch=1" prefetch={false}>
                  Live Watch Stream ({LIVE_WATCH_COUNT})
                </Link>
              </li>
              <li>
                <Link href="/search?orderby=date" prefetch={false}>Latest Uploads</Link>
              </li>
              <li>
                <Link href="/search?orderby=popular" prefetch={false}>Most Popular</Link>
              </li>
              <li>
                <a href="/feed.xml">RSS Feed</a>
              </li>
            </ul>
          </div>
          <div className="f-col">
            <h3>Categories</h3>
            <ul>
              <li>
                <Link href="/search?type=Hindi%20Dubbed%20Anime" prefetch={false}>Anime</Link>
              </li>
              <li>
                <Link href="/search?type=MOVIE" prefetch={false}>Movies</Link>
              </li>
              <li>
                <Link href="/search?type=Cartoon" prefetch={false}>Cartoon</Link>
              </li>
              <li>
                <Link href="/search?status=Ongoing" prefetch={false}>Ongoing Anime</Link>
              </li>
              <li>
                <Link href="/az-list" prefetch={false}>A-Z Complete Index</Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="f-az">
          <div className="f-az-head">
            <strong>A-Z Directory</strong>
            <span>Browse Hindi dubbed anime alphabetically</span>
          </div>
          <ul>
            <li>
              <Link href="/az-list" prefetch={false}>All</Link>
            </li>
            <li>
              <Link href="/az-list?letter=other" prefetch={false}>#</Link>
            </li>
            <li>
              <Link href="/az-list?letter=0-9" prefetch={false}>0-9</Link>
            </li>
            {ALPHABET.map((letter) => (
              <li key={letter}>
                <Link href={`/az-list?letter=${letter}`} prefetch={false}>{letter}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="f-bottom">
          <span>
            NiniAnimeNox does not host or store any media files on its server. All
            streams and downloads are linked from third-party services.
          </span>
          <span>&copy; 2026 NiniAnimeNox. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
