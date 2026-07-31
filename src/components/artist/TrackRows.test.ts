import assert from "node:assert/strict";
import { test } from "vitest";
import { splitIntoColumns } from "@/components/artist/TrackRows";

const nine = [1, 2, 3, 4, 5, 6, 7, 8, 9];

test("nine tracks fill three even columns, top to bottom", () => {
  assert.deepEqual(splitIntoColumns(nine, 3), [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ]);
});

test("a remainder lands in the earlier columns, never orphaning a column", () => {
  // 7 items over 3 columns: 3 + 3 + 1, not 3 + 2 + 2.
  assert.deepEqual(splitIntoColumns([1, 2, 3, 4, 5, 6, 7], 3), [
    [1, 2, 3],
    [4, 5, 6],
    [7],
  ]);
});

test("fewer tracks than columns yields no empty columns", () => {
  assert.deepEqual(splitIntoColumns([1], 3), [[1]]);
  assert.deepEqual(splitIntoColumns([1, 2], 3), [[1], [2]]);
});

test("an empty list yields no columns at all", () => {
  assert.deepEqual(splitIntoColumns([], 3), []);
});

test("every item survives the split, exactly once", () => {
  for (const size of [1, 2, 4, 5, 8, 11, 20]) {
    const items = Array.from({ length: size }, (_, i) => i);
    const flat = splitIntoColumns(items, 3).flat();
    assert.deepEqual(flat, items, `size ${size} must round-trip in order`);
  }
});

test("a degenerate column count does not lose tracks", () => {
  assert.deepEqual(splitIntoColumns(nine, 0), [nine]);
  assert.deepEqual(splitIntoColumns([], 0), []);
});
