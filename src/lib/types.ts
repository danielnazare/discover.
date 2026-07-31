/**
 * Domain model for discover.
 *
 * Shaped for two eras at once:
 *  - today: a hand-curated catalogue, seeded from files
 *  - later: artists sign up and publish their own music
 *
 * That is why every publishable entity carries `ownerId`, `status` and
 * `source`. When auth lands, a self-published row differs from a curated one
 * only by those three fields — no migration of the reading side.
 */

export type PublishStatus = "draft" | "published" | "hidden";

/** How the entity entered the catalogue. */
export type EntitySource = "curated" | "self-published";

/**
 * Licences we accept. `all-rights-reserved` exists so a curated artist can be
 * listed and linked without us serving their audio.
 */
export type LicenseCode =
  | "cc0"
  | "cc-by"
  | "cc-by-sa"
  | "cc-by-nc"
  | "cc-by-nc-sa"
  | "all-rights-reserved";

export type License = {
  code: LicenseCode;
  /** Human label shown next to a track. */
  label: string;
  url: string | null;
  /** Whether we may stream the file ourselves. */
  streamable: boolean;
};

/** Fields shared by everything an artist can own and publish. */
type Publishable = {
  id: string;
  slug: string;
  source: EntitySource;
  /** Future auth user id. `null` for curated rows nobody claimed yet. */
  ownerId: string | null;
  status: PublishStatus;
  createdAt: string;
};

export type ArtistLink = {
  label: string;
  url: string;
};

/**
 * The editorial heart of the project: we only surface artists who are not
 * already amplified elsewhere. `listenersEstimate` is a rough, manually
 * recorded number — it exists to *exclude* artists once they outgrow us, not
 * to rank them.
 */
export type Discovery = {
  listenersEstimate: number | null;
  /** Manually raised by editorial, never computed from play counts. */
  spotlighted: boolean;
  addedAt: string;
};

export type Artist = Publishable & {
  name: string;
  /** One line, shown under the name. */
  tagline: string | null;
  bio: string | null;
  location: string | null;
  /** Free-form: genres, moods, instruments. Lowercase, no spaces. */
  tags: string[];
  links: ArtistLink[];
  /**
   * Portrait, framed 1:2 — the gallery renders it inside a stadium-shaped card
   * and crops to centre, so the subject must sit in the middle.
   */
  imageUrl: string | null;
  /**
   * Wide crop for the artist page banner, framed roughly 4.4:1. A separate
   * field rather than a reframing of `imageUrl`: the gallery card and the banner
   * crop the subject so differently that one source cannot serve both.
   */
  bannerUrl: string | null;
  /**
   * The colour that floods the page while this artist is playing, as a hex
   * string. Belongs to the artist, not the category: two artists in the same
   * section carry different colours.
   *
   * `null` leaves the page on the neutral resting surface.
   */
  surface: string | null;
  /**
   * Which section the artist belongs to. Supplies the nav's centre label only —
   * the colour comes from `surface` above.
   */
  categorySlug: string | null;
  discovery: Discovery;
};

export type ReleaseKind = "single" | "ep" | "album";

export type Release = Publishable & {
  artistId: string;
  title: string;
  kind: ReleaseKind;
  coverUrl: string | null;
  releasedAt: string;
  description: string | null;
};

export type Track = Publishable & {
  artistId: string;
  /** Standalone tracks are allowed — not every artist thinks in releases. */
  releaseId: string | null;
  title: string;
  durationSec: number;
  /** Absolute or app-relative URL to the audio file. */
  audioUrl: string;
  license: LicenseCode;
  tags: string[];
};

/**
 * A track joined with its artist and release. This is what the UI consumes —
 * components never resolve relations themselves.
 */
export type TrackWithContext = Track & {
  artist: Artist;
  release: Release | null;
};
