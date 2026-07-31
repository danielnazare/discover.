import type { Artist, Release, TrackWithContext } from "@/lib/types";

/**
 * Every read the UI is allowed to perform against the catalogue.
 *
 * The whole interface is async even though today's driver reads from memory:
 * that is what lets us swap in Supabase later without touching a single
 * component. Adding a method here is a deliberate act — if a page needs a new
 * shape of data, it belongs in this contract, not in an ad-hoc fetch.
 */
export type CatalogDriver = {
  listArtists(opts?: ListArtistsOptions): Promise<Artist[]>;
  getArtistBySlug(slug: string): Promise<Artist | null>;

  listTracks(opts?: ListTracksOptions): Promise<TrackWithContext[]>;
  getTrackById(id: string): Promise<TrackWithContext | null>;
  listTracksByArtist(artistId: string): Promise<TrackWithContext[]>;

  listReleasesByArtist(artistId: string): Promise<Release[]>;

  /** Distinct tags across published tracks, most frequent first. */
  listTags(): Promise<{ tag: string; count: number }[]>;
};

export type ListArtistsOptions = {
  /** Editorial picks only. */
  spotlighted?: boolean;
  tag?: string;
  limit?: number;
};

export type ListTracksOptions = {
  tag?: string;
  artistId?: string;
  limit?: number;
};

/**
 * Editorial ceiling: above this many estimated listeners, an artist is
 * considered already amplified and drops out of discovery surfaces. They keep
 * their page — we just stop pushing them.
 *
 * Deliberately low. Raising it is a change of mission, not a config tweak.
 */
export const DISCOVERY_LISTENER_CEILING = 5_000;

export function isUnderexposed(artist: Artist): boolean {
  const { listenersEstimate } = artist.discovery;
  return listenersEstimate === null || listenersEstimate <= DISCOVERY_LISTENER_CEILING;
}
