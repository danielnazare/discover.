import { ease } from "@/lib/easing";

/**
 * Geometry for the looping artist row.
 *
 * Kept apart from the component because the scroll wrapping, the arch sizing and
 * the centring all have to agree on exactly the same numbers, and because it is
 * pure arithmetic worth testing on its own.
 */

/** Card size by distance from the playing card, straight from the Figma frames. */
export const CARD_SIZES = [
  { w: 260, h: 520 },
  { w: 220, h: 440 },
  { w: 200, h: 400 },
  { w: 180, h: 360 },
] as const;

export const RESTING = CARD_SIZES[CARD_SIZES.length - 1];

/** Gap between cards, from the frame. */
export const GAP = 16;

/**
 * Copies of the roster rendered side by side.
 *
 * Three is the minimum that keeps a full screen of content on both sides of the
 * viewport at all times, so the wrap can happen off-screen and stay invisible.
 */
export const COPIES = 3;

export function sizeFor(distance: number | null) {
  if (distance === null) return RESTING;
  return CARD_SIZES[Math.min(distance, CARD_SIZES.length - 1)];
}

/**
 * Distance around the ring rather than along the line.
 *
 * The row loops, so the card two places before the first is also two places after
 * the last. Measuring on the ring is what makes the arch continue across the seam
 * instead of flattening there — and it keeps every copy's widths identical, which
 * is what makes the period constant.
 */
export function ringDistance(i: number, active: number, length: number): number {
  const raw = Math.abs(i - active);
  return Math.min(raw, length - raw);
}

/** Widths of one copy of the roster. `active < 0` means nothing is playing. */
export function copyWidths(length: number, active: number): number[] {
  return Array.from({ length }, (_, i) =>
    active < 0 ? RESTING.w : sizeFor(ringDistance(i, active, length)).w,
  );
}

/**
 * Width of one copy, including its trailing gap.
 *
 * Constant whichever card is active — the arch only permutes which cards are wide
 * — which is precisely why the loop can wrap by exactly this amount.
 */
export function period(length: number, active: number): number {
  return copyWidths(length, active).reduce((sum, w) => sum + w + GAP, 0);
}

/**
 * Where card `index` sits inside copy `copyIndex`, given which card is active.
 *
 * `active` and `index` are separate because they are not always the same card:
 * the intro spin has to land a chosen card in the centre while nothing is playing
 * at all (`active === -1`, so every card is at its resting width).
 *
 * Computed rather than measured off the DOM: centring runs the moment the active
 * card changes, while every card is still mid-transition, so
 * `getBoundingClientRect` would report widths that are about to change and the row
 * would settle off-centre.
 */
export function centreOffsetOf(
  length: number,
  active: number,
  index: number,
  copyIndex = 0,
): number {
  const widths = copyWidths(length, active);
  const p = widths.reduce((sum, w) => sum + w + GAP, 0);

  let left = copyIndex * p;
  for (let i = 0; i < index; i++) left += widths[i] + GAP;
  return left + widths[index] / 2;
}

/** Where the active card's centre sits inside copy `copyIndex`. */
export function centreOffsetFor(length: number, active: number, copyIndex = 0): number {
  return centreOffsetOf(length, active, active, copyIndex);
}

/**
 * Where the card being centred should sit on screen at progress `t`.
 *
 * This is the path the centring commands, and correcting `scrollLeft` to hit it
 * every frame is what makes the row unable to wobble: the commanded position only
 * ever moves one way and lands exactly on the centre, whatever the arch is doing
 * to the layout underneath.
 */
export function centringPath(
  startCentre: number,
  viewportCentre: number,
  t: number,
): number {
  const clamped = Math.max(0, Math.min(1, t));
  return startCentre + (viewportCentre - startCentre) * ease(clamped);
}

/**
 * Folds any scroll position back into the middle copy.
 *
 * Shifting by whole periods lands on the identical card in a neighbouring copy,
 * so this never changes what the visitor sees — it only restores the assumption
 * the wrap handler relies on, after a programmatic scroll has carried the row
 * somewhere far away.
 */
export function middleCopyOffset(scrollLeft: number, periodPx: number): number {
  if (periodPx <= 0) return scrollLeft;
  const withinCopy = ((scrollLeft % periodPx) + periodPx) % periodPx;
  return withinCopy + periodPx;
}
