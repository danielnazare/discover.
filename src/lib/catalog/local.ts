import { SEED_ARTISTS, SEED_RELEASES, SEED_TRACKS } from "@/data/seed";
import { TEST_ARTISTS, TEST_TRACKS } from "@/data/seed-test";
import type { Artist, Release, Track, TrackWithContext } from "@/lib/types";

/*
 * The bulk test roster is folded in here and nowhere else, so removing it is a
 * two-line change: drop these spreads and delete `@/data/seed-test`.
 */
const ALL_ARTISTS: Artist[] = [...SEED_ARTISTS, ...TEST_ARTISTS];
const ALL_TRACKS: Track[] = [...SEED_TRACKS, ...TEST_TRACKS];
import {
  isUnderexposed,
  type CatalogDriver,
  type ListArtistsOptions,
  type ListTracksOptions,
} from "@/lib/catalog/driver";

const published = <T extends { status: string }>(rows: T[]) =>
  rows.filter((r) => r.status === "published");

const artistsById = new Map<string, Artist>(ALL_ARTISTS.map((a) => [a.id, a]));
const releasesById = new Map<string, Release>(SEED_RELEASES.map((r) => [r.id, r]));

/**
 * Joins a track to its artist and release. Returns `null` when the artist is
 * missing or unpublished — an orphaned track must never reach the UI, since
 * every surface assumes `track.artist` exists.
 */
function withContext(track: Track): TrackWithContext | null {
  const artist = artistsById.get(track.artistId);
  if (!artist || artist.status !== "published") return null;

  const release = track.releaseId ? releasesById.get(track.releaseId) ?? null : null;
  return { ...track, artist, release: release?.status === "published" ? release : null };
}

/**
 * File-backed catalogue driver.
 *
 * Sorting is stable and explicit rather than relying on seed order, so the
 * behaviour matches what a SQL `order by` will do once this is a real database.
 */
export const localCatalog: CatalogDriver = {
  async listArtists(opts: ListArtistsOptions = {}) {
    let rows = published(ALL_ARTISTS).filter(isUnderexposed);

    if (opts.spotlighted) rows = rows.filter((a) => a.discovery.spotlighted);
    if (opts.tag) rows = rows.filter((a) => a.tags.includes(opts.tag!));

    rows = [...rows].sort((a, b) => b.discovery.addedAt.localeCompare(a.discovery.addedAt));
    return typeof opts.limit === "number" ? rows.slice(0, opts.limit) : rows;
  },

  async getArtistBySlug(slug) {
    return published(ALL_ARTISTS).find((a) => a.slug === slug) ?? null;
  },

  async listTracks(opts: ListTracksOptions = {}) {
    let rows = published(ALL_TRACKS)
      .map(withContext)
      .filter((t): t is TrackWithContext => t !== null);

    if (opts.tag) rows = rows.filter((t) => t.tags.includes(opts.tag!));
    if (opts.artistId) rows = rows.filter((t) => t.artistId === opts.artistId);

    rows = [...rows].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return typeof opts.limit === "number" ? rows.slice(0, opts.limit) : rows;
  },

  async getTrackById(id) {
    const track = published(ALL_TRACKS).find((t) => t.id === id);
    return track ? withContext(track) : null;
  },

  async listTracksByArtist(artistId) {
    return this.listTracks({ artistId });
  },

  async listReleasesByArtist(artistId) {
    return published(SEED_RELEASES)
      .filter((r) => r.artistId === artistId)
      .sort((a, b) => b.releasedAt.localeCompare(a.releasedAt));
  },

  async listTags() {
    const counts = new Map<string, number>();
    for (const track of published(ALL_TRACKS)) {
      for (const tag of track.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  },
};
