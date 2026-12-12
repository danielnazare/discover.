import "server-only";
import { catalog } from "@/lib/catalog";
import { getSelfPublishedArtist } from "@/lib/catalog/self-published";
import type { Artist, TrackWithContext } from "@/lib/types";

/**
 * Follows store slugs, and an artist can live in either source; resolve
 * each one the same way the artist page does (curated first). Slugs that
 * no longer resolve (a deleted page) are dropped silently.
 */
export async function resolveFollowedArtists(
  slugs: string[],
): Promise<{ artist: Artist; tracks: TrackWithContext[] }[]> {
  const resolved = await Promise.all(
    slugs.map(async (slug) => {
      const curated = await catalog.getArtistBySlug(slug);
      if (curated) return { artist: curated, tracks: await catalog.listTracksByArtist(curated.id) };
      return getSelfPublishedArtist(slug);
    }),
  );
  return resolved.filter((r) => r !== null);
}
