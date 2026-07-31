/**
 * Sections, used only for the nav's centre label.
 *
 * The Figma swaps the wordmark for the section name once something plays
 * ("artists", "feminin"). Colour used to live here too, but it belongs to the
 * artist — two artists in the same section flood the page differently. See
 * `Artist.surface` and `@/lib/surface`.
 */

export type Category = {
  slug: string;
  label: string;
};

/** Nothing playing, nothing declared: the wordmark stands. */
export const NEUTRAL_LABEL = "discover.";

export const CATEGORIES: Category[] = [
  { slug: "artists", label: "artists" },
  { slug: "feminin", label: "feminin" },
  { slug: "instrumental", label: "instrumental" },
  { slug: "nuit", label: "nuit" },
];

export function categoryLabel(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return CATEGORIES.find((c) => c.slug === slug)?.label ?? null;
}
