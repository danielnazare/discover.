import assert from "node:assert/strict";
import { test } from "vitest";
import { slugify } from "@/lib/slug";

test("lowercases and joins words with hyphens", () => {
  assert.equal(slugify("Niveau Zéro"), "niveau-zero");
});

test("strips diacritics", () => {
  assert.equal(slugify("Éàçüö"), "eacuo");
});

test("collapses punctuation into single hyphens", () => {
  assert.equal(slugify("Maras   Oleander!!"), "maras-oleander");
});

test("trims leading and trailing hyphens", () => {
  assert.equal(slugify("  --Niveau Zéro--  "), "niveau-zero");
});
