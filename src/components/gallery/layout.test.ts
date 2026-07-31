import assert from "node:assert/strict";
import { test } from "vitest";
import {
  centreOffsetFor,
  centreOffsetOf,
  centringPath,
  copyWidths,
  GAP,
  middleCopyOffset,
  period,
  RESTING,
  ringDistance,
  sizeFor,
} from "@/components/gallery/layout";

const N = 35;

test("ring distance wraps around the seam", () => {
  assert.equal(ringDistance(0, 0, N), 0);
  assert.equal(ringDistance(3, 0, N), 3);
  // The last card is one place *before* the first, not 34 places after it. This
  // is what keeps the arch continuous across the loop.
  assert.equal(ringDistance(N - 1, 0, N), 1);
  assert.equal(ringDistance(N - 2, 0, N), 2);
  assert.equal(ringDistance(1, N - 1, N), 2);
});

test("ring distance never exceeds half the ring", () => {
  for (let a = 0; a < N; a++) {
    for (let i = 0; i < N; i++) {
      assert.ok(ringDistance(i, a, N) <= N / 2, `${i} vs ${a}`);
    }
  }
});

test("the arch reaches three cards either side of the active one", () => {
  const widths = copyWidths(N, 10);
  assert.equal(widths[10], 260, "active");
  assert.equal(widths[9], 220);
  assert.equal(widths[11], 220);
  assert.equal(widths[8], 200);
  assert.equal(widths[7], 180, "beyond the arch");
  assert.equal(widths[20], 180);
});

test("the arch spans the seam when the active card sits at the end", () => {
  const widths = copyWidths(N, N - 1);
  assert.equal(widths[N - 1], 260);
  assert.equal(widths[0], 220, "first card swells because it follows the last");
  assert.equal(widths[1], 200);
});

test("nothing playing leaves every card at the resting size", () => {
  const widths = copyWidths(N, -1);
  assert.ok(widths.every((w) => w === RESTING.w));
  assert.equal(period(N, -1), N * (RESTING.w + GAP));
});

/**
 * The loop teleports by exactly one period, so if the period depended on which
 * card were active the row would visibly jump. This is the invariant the whole
 * illusion rests on.
 */
test("the period is the same whichever card is active", () => {
  const reference = period(N, 0);
  for (let a = 0; a < N; a++) {
    assert.equal(period(N, a), reference, `active index ${a}`);
  }
});

test("playing widens the row by exactly the arch's extra width", () => {
  // 260 + 2×220 + 2×200 + 2×180 replaces 7×180.
  const extra = 260 + 2 * 220 + 2 * 200 - 5 * RESTING.w;
  assert.equal(period(N, 4) - period(N, -1), extra);
});

test("copy offsets are whole multiples of the period", () => {
  const p = period(N, 6);
  assert.equal(centreOffsetFor(N, 6, 1) - centreOffsetFor(N, 6, 0), p);
  assert.equal(centreOffsetFor(N, 6, 2) - centreOffsetFor(N, 6, 0), 2 * p);
});

test("the first card's centre is half a wide card in", () => {
  assert.equal(centreOffsetFor(N, 0, 0), 260 / 2);
});

test("the centre offset grows strictly with the index", () => {
  let previous = -Infinity;
  for (let a = 0; a < N; a++) {
    const offset = centreOffsetFor(N, a, 0);
    assert.ok(offset > previous, `index ${a} must sit right of ${a - 1}`);
    previous = offset;
  }
});

test("every centre offset stays inside its own copy", () => {
  const p = period(N, 0);
  for (let a = 0; a < N; a++) {
    const offset = centreOffsetFor(N, a, 0);
    assert.ok(offset > 0 && offset < p, `index ${a}: ${offset} outside 0..${p}`);
  }
});

test("sizeFor clamps beyond the arch rather than running off the table", () => {
  assert.deepEqual(sizeFor(99), RESTING);
  assert.deepEqual(sizeFor(null), RESTING);
  assert.equal(sizeFor(0).w, 260);
});

/**
 * The opening spin lands a card while nothing is playing, so it asks for an
 * offset with `active === -1`. That case used to be unreachable and returned NaN.
 */
test("a card can be centred while nothing is playing", () => {
  for (let i = 0; i < N; i++) {
    const offset = centreOffsetOf(N, -1, i, 0);
    assert.ok(Number.isFinite(offset), `index ${i} produced ${offset}`);
    assert.equal(offset, i * (RESTING.w + GAP) + RESTING.w / 2);
  }
});

test("centring the active card is the same as asking for its own index", () => {
  for (const a of [0, 1, 7, N - 1]) {
    assert.equal(centreOffsetOf(N, a, a, 0), centreOffsetFor(N, a, 0));
  }
});

test("a resting row's period matches its card offsets", () => {
  const last = centreOffsetOf(N, -1, N - 1, 0) + RESTING.w / 2;
  assert.equal(last + GAP, period(N, -1));
});

test("normalising folds any position into the middle copy", () => {
  const p = 6860;
  // Whatever the spin leaves behind, the result sits in [p, 2p).
  for (const value of [0, 1, p - 1, p, p + 5, 3 * p, 12 * p + 42, -p - 7, -1]) {
    const folded = middleCopyOffset(value, p);
    assert.ok(folded >= p && folded < 2 * p, `${value} -> ${folded}`);
  }
});

test("normalising only ever shifts by whole periods, so nothing moves on screen", () => {
  const p = 6860;
  for (const value of [123, p + 400, 5 * p + 99, -2 * p - 10]) {
    const shift = middleCopyOffset(value, p) - value;
    // `Math.abs` because a negative multiple yields -0, which strict equality
    // distinguishes from 0.
    assert.equal(Math.abs(shift % p), 0, `${value} shifted by ${shift}`);
  }
});

test("normalising is a no-op for a position already in the middle copy", () => {
  const p = 6860;
  assert.equal(middleCopyOffset(p, p), p);
  assert.equal(middleCopyOffset(p + 1234, p), p + 1234);
});

test("a degenerate period leaves the position untouched", () => {
  assert.equal(middleCopyOffset(500, 0), 500);
});

/*
 * The wobble Daniel reported came from the scroll and the card-width transition
 * running on separate clocks. The fix commands the card's on-screen position
 * instead. These cover the property that makes the wobble impossible: the
 * commanded path only ever moves one way, and lands exactly on the centre.
 */
test("the centring path starts where the card is and ends dead centre", () => {
  assert.equal(centringPath(300, 720, 0), 300);
  assert.equal(centringPath(300, 720, 1), 720);
  // Coming from the right lands just as exactly.
  assert.equal(centringPath(1100, 720, 1), 720);
});

test("the centring path never doubles back, from either side", () => {
  for (const start of [120, 300, 719, 721, 1100, 1400]) {
    let previous = start;
    for (let i = 1; i <= 60; i++) {
      const at = centringPath(start, 720, i / 60);
      const movingRight = start < 720;
      assert.ok(
        movingRight ? at >= previous - 1e-9 : at <= previous + 1e-9,
        `start ${start} reversed at t=${i / 60}: ${previous} -> ${at}`,
      );
      previous = at;
    }
  }
});

test("the centring path never overshoots the centre", () => {
  for (let i = 0; i <= 100; i++) {
    assert.ok(centringPath(300, 720, i / 100) <= 720);
    assert.ok(centringPath(1100, 720, i / 100) >= 720);
  }
});

test("the correction cancels an arbitrary layout shift", () => {
  /*
   * Simulates the loop against a layout that lurches unpredictably — which is
   * what the arch does while its widths animate, and what a long frame turns into
   * a sudden jump. After each correction the card must sit exactly where the path
   * says, so what the visitor sees is the path and nothing else.
   */
  const viewportCentre = 720;
  const startCentre = 328;

  // Deliberately nasty: a big early jump, then noise, then a slow drift.
  const layoutAt = (t: number) =>
    5000 + (t > 0.02 ? 100 : 0) + Math.sin(t * 37) * 25 + t * 60;

  let scroll = layoutAt(0) - startCentre;
  let previousPainted = startCentre;

  for (let i = 0; i <= 60; i++) {
    const t = i / 60;
    const want = centringPath(startCentre, viewportCentre, t);

    const actual = layoutAt(t) - scroll;
    scroll += actual - want;

    const painted = layoutAt(t) - scroll;
    assert.ok(Math.abs(painted - want) < 1e-9, `t=${t}: painted ${painted}, want ${want}`);
    assert.ok(painted >= previousPainted - 1e-9, `t=${t} went backwards`);
    previousPainted = painted;
  }

  assert.ok(Math.abs(previousPainted - viewportCentre) < 1e-9, "did not land centred");
});

test("cards keep a 1:2 ratio at every size", () => {
  for (const d of [0, 1, 2, 3, 10]) {
    const { w, h } = sizeFor(d);
    assert.equal(h, w * 2, `distance ${d}`);
  }
});
