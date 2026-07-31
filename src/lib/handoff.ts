"use client";

import { create } from "zustand";
import { CARD_SIZES } from "@/components/gallery/layout";
import { BANNER_H } from "@/lib/artistPage";

/**
 * The handoff between the playing card and the artist page's banner.
 *
 * The two shapes are made to meet rather than being morphed into each other.
 * Leaving the gallery, the playing card keeps its width and drops to the
 * banner's height; arriving, the banner starts at exactly that box — the card's
 * width, centred — and opens to full width. The card ends where the banner
 * begins, so the cut lands on two identical rectangles and the eye reads one
 * object continuing.
 *
 * This is deliberately not the View Transitions API. That was tried first and
 * the mechanism works, but the card lives in a horizontally scrolled row, and
 * the browser places its snapshot at `-scrollLeft` rather than at the position
 * it occupies on screen — measured at 6470px off to the left, exactly the
 * scroller's offset. Every fix for that involves a stand-in element duplicated
 * over the gallery. Two plain animations that agree on a shape need none of it,
 * and they also give the movement its two beats — height, then width — which a
 * morph interpolates into one diagonal.
 */

/**
 * The box both ends agree on: the playing card's width, the banner's height.
 * Written here rather than twice, because the whole effect is that these two
 * numbers match on either side of the navigation.
 */
export const HANDOFF_W = CARD_SIZES[0].w;
export const HANDOFF_H = BANNER_H;

/** The card's fall to the banner's height. */
export const HANDOFF_SHRINK_MS = 260;
/** The banner's opening, once the new page is up. */
export const HANDOFF_OPEN_MS = 620;

type HandoffStore = {
  /** The artist being handed over to, while the card is collapsing. */
  slug: string | null;
  begin(slug: string): void;
  /** Cleared by the banner once it has taken over. */
  clear(): void;
};

export const useHandoff = create<HandoffStore>((set) => ({
  slug: null,
  begin: (slug) => set({ slug }),
  clear: () => set({ slug: null }),
}));
