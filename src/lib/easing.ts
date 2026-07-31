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
 * A spring, sampled into a CSS `linear()` easing function.
 *
 * A `cubic-bezier` cannot overshoot past its endpoint, so nothing eased with one
 * ever carries momentum — it arrives and stops. `linear()` takes an arbitrary
 * list of samples, which means a real spring can be integrated here and handed to
 * CSS as a plain easing, with no animation library at runtime and no JavaScript
 * on the frame path.
 *
 * The integration is a straightforward damped harmonic oscillator, `m·x'' =
 * −k·x − c·x'`, stepped at a fixed 1ms and run until the mass has both settled
 * and stopped moving. Returning the duration alongside the curve matters: a
 * spring's duration is a *result* of its physics, not a number you pick, and
 * pairing the curve with a duration it did not come from is what makes springs
 * look wrong.
 */
export function spring({
  stiffness = 180,
  damping = 22,
  mass = 1,
  restDelta = 0.002,
}: {
  stiffness?: number;
  damping?: number;
  mass?: number;
  restDelta?: number;
} = {}): { css: string; durationMs: number } {
  const dt = 0.001;
  /** Distance still to travel: starts at 1, settles at 0. */
  let x = 1;
  let velocity = 0;

  const samples: number[] = [0];
  const maxSteps = 4000;
  let steps = 0;

  while (steps < maxSteps) {
    const acceleration = (-stiffness * x - damping * velocity) / mass;
    velocity += acceleration * dt;
    x += velocity * dt;
    steps++;
    samples.push(1 - x);

    if (Math.abs(x) < restDelta && Math.abs(velocity) < restDelta) break;
  }

  const durationMs = steps;

  /*
   * One sample per millisecond is far more than `linear()` needs — it walks the
   * list linearly between stops, so a few dozen evenly spaced points reproduce
   * the curve to well under a pixel. Keeping the list short keeps the stylesheet
   * readable and the parse cheap.
   */
  const wanted = 48;
  const stride = Math.max(1, Math.floor(samples.length / wanted));
  const points: string[] = [];
  for (let i = 0; i < samples.length; i += stride) {
    const at = (i / (samples.length - 1)) * 100;
    points.push(`${samples[i].toFixed(4)} ${at.toFixed(2)}%`);
  }
  // Land exactly on 1, whatever the sampling left behind.
  points.push("1 100%");

  return { css: `linear(${points.join(",")})`, durationMs };
}

/**
 * A spring with a wind-up: the value pulls the *wrong* way first, then goes.
 *
 * A move that starts at its destination-bound velocity reads as instantaneous
 * however long it lasts — the eye has nothing to anticipate. Pulling back first
 * gives it two beats, a gather and a release, which is what makes a movement look
 * decided rather than switched on. It is the oldest trick in animation and it
 * costs nothing here: `linear()` accepts values outside 0–1, so the whole thing
 * is still one easing function on one transition.
 *
 * `back` is expressed as a fraction of the travel, so it scales with whatever it
 * is applied to — a card moving 24px and a pill falling 220px both gather in
 * proportion.
 *
 * Note what this does to properties that clamp. An opacity going 1 → 0 winds up
 * *above* 1, which the browser pins at 1, so it holds for a beat before leaving.
 * That is the same gather, and it is why the fade reads as deliberate too.
 */
export function springAnticipate({
  back = 0.12,
  backMs = 160,
  ...opts
}: Parameters<typeof spring>[0] & { back?: number; backMs?: number } = {}): {
  css: string;
  durationMs: number;
} {
  const release = spring(opts);
  const releaseSamples = parseSamples(release.css);

  const gather: number[] = [];
  for (let t = 0; t <= backMs; t++) {
    const u = t / backMs;
    // Decelerating into the held-back pose, so the gather settles rather than
    // slamming into the turn.
    gather.push(-back * (1 - (1 - u) ** 2));
  }

  const durationMs = backMs + release.durationMs;
  const points: string[] = [];

  const push = (value: number, atMs: number) =>
    points.push(`${value.toFixed(4)} ${((atMs / durationMs) * 100).toFixed(2)}%`);

  const gatherStride = Math.max(1, Math.floor(gather.length / 10));
  for (let i = 0; i < gather.length; i += gatherStride) push(gather[i], i);

  for (let i = 0; i < releaseSamples.length; i++) {
    const atMs = backMs + (i / (releaseSamples.length - 1)) * release.durationMs;
    // Remapped so the release starts from the held-back value rather than 0.
    push(-back + (1 + back) * releaseSamples[i], atMs);
  }
  points.push("1 100%");

  return { css: `linear(${points.join(",")})`, durationMs };
}

/** Reads the values back out of a `linear(...)` string. */
function parseSamples(css: string): number[] {
  return css
    .slice("linear(".length, -1)
    .split(",")
    .map((part) => Number.parseFloat(part.trim()));
}

/*
 * The three springs the handover is built from. Solved once at module load —
 * they are constants, not per-render work.
 *
 * Each carries its own duration, and callers must use it rather than a round
 * number: the curve and the duration are two halves of the same physics.
 *
 * All three wind up first. Without it the handover measured right and still felt
 * abrupt: every element left at full speed from its first frame.
 */

/** The card's fall. The longest gather of the three — it is the hero move. */
export const SPRING_FALL = springAnticipate({
  back: 0.14,
  backMs: 220,
  stiffness: 190,
  damping: 22,
});
/** Things leaving or arriving. A shorter gather, and no bounce on landing. */
export const SPRING_SOFT = springAnticipate({
  back: 0.1,
  backMs: 150,
  stiffness: 260,
  damping: 30,
});
/** The banner's unfurl. Gathers by narrowing a touch before it opens, and lands
    without overshoot — past 100% width it would push out of the page. */
export const SPRING_OPEN = springAnticipate({
  back: 0.06,
  backMs: 190,
  stiffness: 150,
  damping: 26,
});

/**
 * The project's standard easing, shared by the colour flood, the arch and the
 * row's scroll. Kept as one definition so they cannot drift apart.
 */
export const EASE_CUBIC_BEZIER = [0.22, 1, 0.36, 1] as const;
export const EASE_CSS = `cubic-bezier(${EASE_CUBIC_BEZIER.join(",")})`;
export const ease = cubicBezier(...EASE_CUBIC_BEZIER);
