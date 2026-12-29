import { redirect } from "next/navigation";
import { ANIME_SUMMARIES } from "@/lib/catalog";

interface LegacyAnimePageProps {
  searchParams: Promise<{ id?: string }>;
}

export default async function LegacyAnimeRedirectPage({
  searchParams,
}: LegacyAnimePageProps) {
  const { id } = await searchParams;
  const parsed = id ? parseInt(id, 10) : NaN;
  if (Number.isFinite(parsed) && parsed > 0) {
    redirect(`/anime/${parsed}`);
  }
  const firstId = ANIME_SUMMARIES[0]?.id;
  if (firstId) {
    redirect(`/anime/${firstId}`);
  }
  redirect("/");
}
