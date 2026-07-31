import assert from "node:assert/strict";
import { test } from "vitest";
import { cubicBezier, ease, EASE_CUBIC_BEZIER } from "@/lib/easing";

test("the curve is pinned at both ends", () => {
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
});

test("progress outside 0..1 is clamped rather than extrapolated", () => {
  assert.equal(ease(-0.5), 0);
  assert.equal(ease(1.5), 1);
});

test("the curve never goes backwards", () => {
  let previous = -Infinity;
  for (let i = 0; i <= 100; i++) {
    const value = ease(i / 100);
    assert.ok(value >= previous, `dipped at ${i / 100}`);
    previous = value;
  }
});

test("linear control points give back the identity", () => {
  const linear = cubicBezier(0, 0, 1, 1);
  for (const p of [0.1, 0.25, 0.5, 0.75, 0.9]) {
    assert.ok(Math.abs(linear(p) - p) < 1e-6, `${p} -> ${linear(p)}`);
  }
});

test("cubic-bezier(0.22,1,0.36,1) front-loads its movement", () => {
  // The design's curve: most of the distance is covered early, then it settles.
  // This is what lets the scroll and the width transition cancel out.
  assert.ok(ease(0.25) > 0.6, `quarter of the way: ${ease(0.25)}`);
  assert.ok(ease(0.5) > 0.9, `halfway: ${ease(0.5)}`);
  assert.ok(ease(0.9) > 0.99, `near the end: ${ease(0.9)}`);
});

test("the solver matches the curve's own x for the y it returns", () => {
  /*
   * Round-trip check: for a sampled parameter t, the eased value at x(t) must be
   * y(t). This is what catches a Newton-Raphson that stalls or diverges.
   */
  const [x1, y1, x2, y2] = EASE_CUBIC_BEZIER;
  const at = (t: number, a: number, b: number) => {
    const inv = 1 - t;
    return 3 * inv * inv * t * a + 3 * inv * t * t * b + t * t * t;
  };

  for (let i = 1; i < 20; i++) {
    const t = i / 20;
    const x = at(t, x1, x2);
    const y = at(t, y1, y2);
    assert.ok(Math.abs(ease(x) - y) < 1e-3, `t=${t}: ease(${x}) gave ${ease(x)}, want ${y}`);
  }
});

test("a curve with a near-vertical start still resolves", () => {
  // Newton alone stalls here; the bisection fallback has to carry it.
  const steep = cubicBezier(0, 0.9, 0.1, 1);
  for (let i = 0; i <= 20; i++) {
    const value = steep(i / 20);
    assert.ok(Number.isFinite(value), `NaN at ${i / 20}`);
    assert.ok(value >= 0 && value <= 1.0001, `out of range at ${i / 20}: ${value}`);
  }
});
