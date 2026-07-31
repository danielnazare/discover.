/**
 * A CSS `cubic-bezier` evaluated in JavaScript.
 *
 * Needed because two things have to move in lockstep: the cards' width
 * transition, which CSS drives, and the row's scroll position, which we drive.
 * `scrollTo({ behavior: "smooth" })` has its own duration and curve — chosen by
 * the browser, different per engine — so pairing it with a CSS transition makes
 * the content shift under the scroll and the row visibly jitters before settling.
 * Running our own animation on the identical curve removes that entirely.
 */

/** The x-coordinate of a cubic Bézier with P0 = (0,0) and P3 = (1,1). */
function bezier(t: number, a: number, b: number): number {
  // Expanded Bernstein form: 3(1-t)²t·a + 3(1-t)t²·b + t³
  const inv = 1 - t;
  return 3 * inv * inv * t * a + 3 * inv * t * t * b + t * t * t;
}

function bezierSlope(t: number, a: number, b: number): number {
  const inv = 1 - t;
  return 3 * inv * inv * a + 6 * inv * t * (b - a) + 3 * t * t * (1 - b);
}

/**
 * Returns `progress → eased progress` for `cubic-bezier(x1, y1, x2, y2)`.
 *
 * The curve is parametric, so the parameter that yields a given x has to be
 * solved for. Newton-Raphson converges in a handful of steps on the curves CSS
 * allows; a bisection fallback covers the near-vertical segments where the
 * derivative approaches zero and Newton would stall.
 */
export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): (progress: number) => number {
  // A linear curve needs no solving, and skipping it avoids a divide by zero.
  if (x1 === y1 && x2 === y2) return (p) => p;

  return (progress: number) => {
    if (progress <= 0) return 0;
    if (progress >= 1) return 1;

    let t = progress;
    for (let i = 0; i < 8; i++) {
      const x = bezier(t, x1, x2) - progress;
      if (Math.abs(x) < 1e-6) return bezier(t, y1, y2);

      const slope = bezierSlope(t, x1, x2);
      if (Math.abs(slope) < 1e-6) break;
      t -= x / slope;
    }

    let low = 0;
    let high = 1;
    t = progress;
    for (let i = 0; i < 24; i++) {
      const x = bezier(t, x1, x2);
      if (Math.abs(x - progress) < 1e-6) break;
      if (x > progress) high = t;
      else low = t;
      t = (low + high) / 2;
    }

    return bezier(t, y1, y2);
  };
}

/**
 * The project's standard easing, shared by the colour flood, the arch and the
 * row's scroll. Kept as one definition so they cannot drift apart.
 */
export const EASE_CUBIC_BEZIER = [0.22, 1, 0.36, 1] as const;
export const EASE_CSS = `cubic-bezier(${EASE_CUBIC_BEZIER.join(",")})`;
export const ease = cubicBezier(...EASE_CUBIC_BEZIER);
