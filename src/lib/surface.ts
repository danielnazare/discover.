"use client";

import { usePlayer } from "@/lib/player/store";
import { usePageCategory } from "@/lib/pageCategory";
import { categoryLabel, NEUTRAL_LABEL } from "@/lib/categories";

/**
 * Resolves the colour the page is currently flooded with, and the ink it needs.
 */

/** The resting surface, from `website.home`. */
export const NEUTRAL_SURFACE = "#E8E8E8";

export type Surface = {
  color: string;
  ink: "light" | "dark";
  /** The nav's centre label. */
  label: string;
};

/**
 * Picks light or dark ink by luminance rather than storing it per artist: with a
 * colour per artist there would be dozens of chances to get the pairing wrong by
 * hand, and the answer is computable.
 *
 * Threshold 0.35 in relative luminance, which sits comfortably between the
 * designer's two surfaces (#4C1508 ≈ 0.03, #E8E8E8 ≈ 0.80).
 */
export function inkFor(hex: string): "light" | "dark" {
  return relativeLuminance(hex) > 0.35 ? "dark" : "light";
}

/** WCAG relative luminance. Returns 0 for anything unparseable. */
function relativeLuminance(hex: string): number {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return 0;

  const int = parseInt(m[1], 16);
  const channels = [(int >> 16) & 255, (int >> 8) & 255, int & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/**
 * Precedence:
 *
 * 1. **What is playing.** Music wins over location: start a track, navigate, and
 *    the page stays the colour of what you are hearing.
 * 2. **What the route declares.** The artist page floods with its artist's colour
 *    on arrival, before any playback.
 * 3. **Neutral.**
 */
export function useActiveSurface(): Surface {
  const playing = usePlayer((s) => s.queue[s.index]?.artist ?? null);
  const declared = usePageCategory((s) => s.artist);

  const artist = playing ?? declared;
  const color = artist?.surface ?? NEUTRAL_SURFACE;

  return {
    color,
    ink: inkFor(color),
    label: (artist && categoryLabel(artist.categorySlug)) || NEUTRAL_LABEL,
  };
}
