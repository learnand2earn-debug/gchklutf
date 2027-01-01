import type {
  CatalogMeta,
  CollectionsData,
  MobileAnimeDetail,
  MobileStream,
  MobileSummary,
} from "../types";

export interface LoadedCatalog {
  summaries: MobileSummary[];
  byId: Map<number, MobileSummary>;
  collections: CollectionsData;
  redirects: Record<string, number>;
  meta: CatalogMeta;
}

let catalogPromise: Promise<LoadedCatalog> | null = null;
const detailShardCache = new Map<number, Record<string, MobileAnimeDetail>>();
const streamShardCache = new Map<number, Record<string, MobileStream>>();

export function loadCatalog(): Promise<LoadedCatalog> {
  if (!catalogPromise) {
    catalogPromise = Promise.all([
      fetch("./data/summaries.json").then((r) => r.json() as Promise<MobileSummary[]>),
      fetch("./data/collections.json").then((r) => r.json() as Promise<CollectionsData>),
      fetch("./data/redirects.json").then((r) => r.json() as Promise<Record<string, number>>),
      fetch("./data/meta.json").then((r) => r.json() as Promise<CatalogMeta>),
    ]).then(([summaries, collections, redirects, meta]) => {
      const byId = new Map<number, MobileSummary>();
      for (const s of summaries) byId.set(s.id, s);
      return { summaries, byId, collections, redirects, meta };
    });
  }
  return catalogPromise;
}

export async function loadAnimeDetail(
  rawId: number,
  shardCount = 64
): Promise<MobileAnimeDetail | null> {
  const catalog = await loadCatalog();
  const id = catalog.redirects[String(rawId)] || rawId;
  const shard = id % shardCount;

  let bucket = detailShardCache.get(shard);
  if (!bucket) {
    const res = await fetch(`./data/details/${shard}.json`);
    if (!res.ok) return null;
    bucket = (await res.json()) as Record<string, MobileAnimeDetail>;
    detailShardCache.set(shard, bucket);
  }
  return bucket[String(id)] || null;
}

export async function loadAnimeStream(
  rawId: number,
  shardCount = 32
): Promise<MobileStream | null> {
  const catalog = await loadCatalog();
  const id = catalog.redirects[String(rawId)] || rawId;
  const shard = id % shardCount;

  let bucket = streamShardCache.get(shard);
  if (!bucket) {
    const res = await fetch(`./data/streams/${shard}.json`);
    if (!res.ok) return null;
    bucket = (await res.json()) as Record<string, MobileStream>;
    streamShardCache.set(shard, bucket);
  }
  return bucket[String(id)] || null;
}
