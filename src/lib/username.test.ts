import assert from "node:assert/strict";
import { test } from "vitest";
import { USERNAME_PATTERN, normalizeUsername } from "@/lib/username";

test("typed names become valid usernames", () => {
  assert.equal(normalizeUsername("  Nina Okafor "), "nina_okafor");
  assert.equal(normalizeUsername("Zoé-K"), "zoe_k");
  assert.ok(USERNAME_PATTERN.test(normalizeUsername("Nina Okafor")));
});

test("pattern rejects what the DB constraint rejects", () => {
  assert.ok(!USERNAME_PATTERN.test("ab"));
  assert.ok(!USERNAME_PATTERN.test("nina.okafor"));
  assert.ok(!USERNAME_PATTERN.test("a".repeat(31)));
});
