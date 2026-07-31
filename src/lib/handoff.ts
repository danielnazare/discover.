"use client";

import { create } from "zustand";
import { CARD_SIZES } from "@/components/gallery/layout";
import { BANNER_H } from "@/lib/artistPage";
import { SPRING_FALL, SPRING_OPEN, SPRING_SOFT } from "@/lib/easing";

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

/*
 * The four beats. They overlap on purpose — each starts while the one before it
 * is still finishing, so the whole thing reads as a single movement rather than
 * a queue of animations.
 *
 * Every duration comes from the spring that drives it. A spring's duration is a
 * result of its physics, not a number to pick, and pairing a spring curve with a
 * duration it did not come from is exactly what makes springs look wrong.
 */

/** 1. The row leaves, one card at a time. */
export const HANDOFF_FADE_MS = SPRING_SOFT.durationMs;
/**
 * Cards go in order of their distance from the one playing, the farthest first,
 * so the row empties from the edges inward and the attention closes on the pill.
 * Wide enough apart to be read as one-after-another rather than as a single
 * blurred wipe.
 */
export const HANDOFF_STAGGER_MS = 70;
export const HANDOFF_STAGGER_STEPS = 7;

/**
 * 2. The card's fall, begun while the nearer cards are still going.
 *
 * Shorter than it looks, because the spring now opens with its own 220ms
 * wind-up — the pause before the fall is inside the curve rather than in front
 * of it. Timed so the card lands just after the last of the row has gone.
 */
export const HANDOFF_SHRINK_DELAY_MS = 240;
export const HANDOFF_SHRINK_MS = SPRING_FALL.durationMs;

/** When the navigation is finally allowed to happen. */
export const HANDOFF_NAV_MS = HANDOFF_SHRINK_DELAY_MS + HANDOFF_SHRINK_MS;

/** 3. The banner's opening, once the new page is up. */
export const HANDOFF_OPEN_MS = SPRING_OPEN.durationMs;

/** 4. The content, section after section, while the banner is still opening. */
export const HANDOFF_CONTENT_DELAY_MS = 180;
export const HANDOFF_CONTENT_STAGGER_MS = 90;
export const HANDOFF_CONTENT_MS = SPRING_SOFT.durationMs;

/** How long a card waits before fading, given its distance from the playing one. */
export function fadeDelayFor(distance: number | null): number {
  if (distance === null) return 0;
  const steps = HANDOFF_STAGGER_STEPS - Math.min(distance, HANDOFF_STAGGER_STEPS);
  return steps * HANDOFF_STAGGER_MS;
}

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
