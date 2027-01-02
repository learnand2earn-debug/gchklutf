import type { MobileStream, MobileSummary } from "../types";

const runtimeCache = new Map<number, MobileStream | null>();

function cleanQuery(title: string): string {
  return String(title || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\[[^\]]*\]/g, " ")
    .replace(/\b(hindi|dubbed|dub|subbed|sub|in hindi|movie|movies|season\s*\d+|s\d+|part\s*\d+|full|hd|remake|series|episodes?)\b/gi, " ")
    .replace(/[^a-zA-Z0-9\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function resolveRuntimeStream(
  summary: MobileSummary
): Promise<MobileStream | null> {
  if (runtimeCache.has(summary.id)) {
    return runtimeCache.get(summary.id) || null;
  }
  const rawTitle = summary.en || summary.nt;
  const q = cleanQuery(rawTitle);
  if (!q || q.length < 2) return null;

  const isMovie = summary.type === "MOVIE" || summary.status === "Movie";
  let malId = 0;
  let epCount = isMovie ? 1 : 12;
  let imdbId = "";

  // 1. Try AniList GraphQL for anime MAL ID (unlocks PlayDrive Hindi Multi-Audio!)
  if (summary.type !== "Cartoon") {
    try {
      const ctrl = new AbortController();
      setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch("https://graphql.anilist.co", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query:
            "query ($s: String) { Media(search: $s, type: ANIME) { idMal episodes format } }",
          variables: { s: q },
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const media = json?.data?.Media;
        if (media?.idMal) {
          malId = Number(media.idMal);
          if (!isMovie && media.episodes) {
            epCount = Math.min(Number(media.episodes), 60);
          }
        }
      }
    } catch {}
  }

  // 2. Try IMDb fast suggest API for IMDb tt-ID (unlocks VidFast HD for Anime, Movies & Cartoons!)
  try {
    const slug = q.toLowerCase().slice(0, 40).replace(/\s+/g, "_");
    const first = /[a-z0-9]/.test(slug[0]) ? slug[0] : "a";
    const ctrl = new AbortController();
    setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(
      `https://v3.sg.media-imdb.com/suggestion/${first}/${encodeURIComponent(slug)}.json`,
      { signal: ctrl.signal }
    );
    if (res.ok) {
      const data = await res.json();
      const hits = (data?.d || []).filter(
        (x: { id?: string }) => x?.id && String(x.id).startsWith("tt")
      );
      if (hits.length > 0) {
        const pref = hits.find((x: { qid?: string }) => {
          const qid = String(x.qid || "").toLowerCase();
          return isMovie
            ? qid.includes("movie")
            : qid.includes("series");
        });
        imdbId = (pref || hits[0]).id;
      }
    }
  } catch {}

  if (!malId && !imdbId) {
    runtimeCache.set(summary.id, null);
    return null;
  }

  const count = isMovie ? 1 : Math.max(1, epCount);
  const episodes = [];
  for (let e = 1; e <= count; e++) {
    const ep2 = String(e).padStart(2, "0");
    const servers = [];
    if (malId) {
      servers.push({
        name: "NoxPlay (Hindi / Multi-Audio)",
        url: `https://playdrive.sbs/anime/embed/${malId}/${ep2}`,
        type: "embed",
      });
    }
    if (imdbId) {
      servers.push({
        name: "Server 1 (VidFast HD)",
        url: isMovie
          ? `https://vidfast.pro/movie/${imdbId}?autoPlay=false`
          : `https://vidfast.pro/tv/${imdbId}/1/${e}?autoPlay=false`,
        type: "embed",
      });
    }
    episodes.push({
      number: e,
      label: isMovie ? "Full Movie" : `Episode ${e}`,
      key: String(e),
      servers,
    });
  }

  const built: MobileStream = { title: rawTitle, episodes };
  runtimeCache.set(summary.id, built);
  return built;
}
