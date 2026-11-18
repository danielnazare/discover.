import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Artist, License, Release, Track, TrackWithContext } from "@/lib/types";

/**
 * Reads a self-published artist straight from Supabase, bypassing
 * `CatalogDriver` entirely. Deliberately separate from `src/lib/catalog/`:
 * the curated gallery and homepage keep reading only the seeded local
 * catalogue (see the plan this shipped under) — this is a narrow fallback
 * used only by the artist page, for artists the seed driver doesn't know
 * about.
 */

type ArtistRow = {
  id: string;
  slug: string;
  source: "curated" | "self-published";
  status: "draft" | "published" | "hidden";
  name: string;
  tagline: string | null;
  bio: string | null;
  location: string | null;
  tags: string[];
  links: { label: string; url: string }[];
  image_url: string | null;
  banner_url: string | null;
  surface: string | null;
  category_slug: string | null;
  listeners_estimate: number | null;
  spotlighted: boolean;
  added_at: string;
  created_at: string;
  owner_id: string;
};

type ReleaseRow = {
  id: string;
  slug: string;
  source: "curated" | "self-published";
  status: "draft" | "published" | "hidden";
  artist_id: string;
  title: string;
  kind: "single" | "ep" | "album";
  cover_url: string | null;
  released_at: string;
  description: string | null;
  created_at: string;
  owner_id: string | null;
};

type TrackRow = {
  id: string;
  slug: string;
  source: "curated" | "self-published";
  status: "draft" | "published" | "hidden";
  artist_id: string;
  release_id: string | null;
  title: string;
  duration_sec: number;
  audio_url: string;
  license: License["code"];
  tags: string[];
  created_at: string;
  owner_id: string | null;
};

function mapArtist(row: ArtistRow): Artist {
  return {
    id: row.id,
    slug: row.slug,
    source: row.source,
    ownerId: row.owner_id,
    status: row.status,
    createdAt: row.created_at,
    name: row.name,
    tagline: row.tagline,
    bio: row.bio,
    location: row.location,
    tags: row.tags,
    links: row.links,
    imageUrl: row.image_url,
    bannerUrl: row.banner_url,
    surface: row.surface,
    categorySlug: row.category_slug,
    discovery: {
      listenersEstimate: row.listeners_estimate,
      spotlighted: row.spotlighted,
      addedAt: row.added_at,
    },
  };
}

function mapRelease(row: ReleaseRow): Release {
  return {
    id: row.id,
    slug: row.slug,
    source: row.source,
    ownerId: row.owner_id,
    status: row.status,
    createdAt: row.created_at,
    artistId: row.artist_id,
    title: row.title,
    kind: row.kind,
    coverUrl: row.cover_url,
    releasedAt: row.released_at,
    description: row.description,
  };
}

function mapTrack(row: TrackRow): Track {
  return {
    id: row.id,
    slug: row.slug,
    source: row.source,
    ownerId: row.owner_id,
    status: row.status,
    createdAt: row.created_at,
    artistId: row.artist_id,
    releaseId: row.release_id,
    title: row.title,
    durationSec: row.duration_sec,
    audioUrl: row.audio_url,
    license: row.license,
    tags: row.tags,
  };
}

export async function getSelfPublishedArtist(slug: string): Promise<{
  artist: Artist;
  tracks: TrackWithContext[];
  releases: Release[];
} | null> {
  const supabase = await createClient();

  const { data: artistRow } = await supabase
    .from("artists")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle<ArtistRow>();
  if (!artistRow) return null;

  const artist = mapArtist(artistRow);

  const [{ data: trackRows }, { data: releaseRows }] = await Promise.all([
    supabase
      .from("tracks")
      .select("*")
      .eq("artist_id", artistRow.id)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .returns<TrackRow[]>(),
    supabase
      .from("releases")
      .select("*")
      .eq("artist_id", artistRow.id)
      .eq("status", "published")
      .order("released_at", { ascending: false })
      .returns<ReleaseRow[]>(),
  ]);

  const releases = (releaseRows ?? []).map(mapRelease);
  const releasesById = new Map(releases.map((r) => [r.id, r]));

  const tracks: TrackWithContext[] = (trackRows ?? []).map((row) => {
    const track = mapTrack(row);
    return {
      ...track,
      artist,
      release: track.releaseId ? (releasesById.get(track.releaseId) ?? null) : null,
    };
  });

  return { artist, tracks, releases };
}
