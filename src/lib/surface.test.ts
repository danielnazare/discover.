import assert from "node:assert/strict";
import { test } from "vitest";
import { inkFor, NEUTRAL_SURFACE } from "@/lib/surface";
import { SEED_ARTISTS } from "@/data/seed";
import { TEST_ARTISTS } from "@/data/seed-test";
import { SURFACE_COLORS, surfaceProvenance } from "@/data/surface-colors";

test("the designer's two surfaces resolve to the ink they use in the frames", () => {
  assert.equal(inkFor("#387070"), "light");
  assert.equal(inkFor("#4C1508"), "light");
  assert.equal(inkFor(NEUTRAL_SURFACE), "dark");
});

test("ink flips at the extremes", () => {
  assert.equal(inkFor("#000000"), "light");
  assert.equal(inkFor("#FFFFFF"), "dark");
});

test("unparseable colours fall back to light ink rather than throwing", () => {
  // Dark is the assumed default, so a bad value stays readable instead of
  // rendering white-on-white.
  assert.equal(inkFor("not a colour"), "light");
  assert.equal(inkFor(""), "light");
  assert.equal(inkFor("#abc"), "light");
});

test("hex parsing tolerates the shapes we might store", () => {
  assert.equal(inkFor("#e8e8e8"), "dark");
  assert.equal(inkFor("e8e8e8"), "dark", "no leading hash");
  assert.equal(inkFor("  #E8E8E8  "), "dark", "padded");
});

test("every artist surface in the catalogue is a parseable dark colour", () => {
  const artists = [...SEED_ARTISTS, ...TEST_ARTISTS];
  assert.ok(artists.length > 30);

  for (const artist of artists) {
    assert.ok(artist.surface, `${artist.name} needs a surface colour`);
    assert.match(
      artist.surface!,
      /^#[0-9A-Fa-f]{6}$/,
      `${artist.name}: ${artist.surface} is not a 6-digit hex`,
    );
    // The whole roster is meant to sit in the designer's dark register; a light
    // one would need dark ink and would break the white nav and captions.
    assert.equal(inkFor(artist.surface!), "light", `${artist.name} is too light`);
  }
});

test("every artist portrait has an extracted colour", () => {
  // A portrait added without re-running `npm run colors` would silently leave
  // that artist on the neutral surface.
  for (const artist of [...SEED_ARTISTS, ...TEST_ARTISTS]) {
    if (!artist.imageUrl) continue;
    assert.ok(
      surfaceProvenance(artist.imageUrl),
      `${artist.imageUrl} is missing from surface-colors.json — run npm run colors`,
    );
  }
});

test("the roster still carries plenty of distinct colours", () => {
  /*
   * Not a uniqueness assertion: colours are derived from photographs now, so two
   * artists whose portraits share a palette legitimately land on the same hex.
   * What matters is that the flood is not effectively one colour — the mock
   * photos are largely greyscale, and an earlier version of the extractor
   * collapsed 40 of 42 images onto a single slate blue.
   */
  const artists = [...SEED_ARTISTS, ...TEST_ARTISTS];
  const unique = new Set(artists.map((a) => a.surface));
  assert.ok(
    unique.size >= artists.length * 0.8,
    `only ${unique.size} distinct colours across ${artists.length} artists`,
  );
});

test("every colour is derived from its image, one way or the other", () => {
  const entries = Object.entries(SURFACE_COLORS).filter(([path]) =>
    /\/artists\/(test|placeholder)-\d+\.jpg$/.test(path),
  );
  assert.ok(entries.length > 0);

  for (const [path, value] of entries) {
    assert.ok(
      value.source === "accent" || value.source === "monochrome",
      `${path}: unexpected provenance ${value.source}`,
    );
  }
});

test("black-and-white artwork yields a monochrome surface, not an invented hue", () => {
  /*
   * A B&W photograph is an artistic choice, so the page follows it instead of
   * fabricating a colour the artist never used. These surfaces must be genuinely
   * neutral — a saturated one would contradict the artwork on screen.
   */
  const mono = Object.entries(SURFACE_COLORS).filter(([, v]) => v.source === "monochrome");
  assert.ok(mono.length > 0, "no monochrome fixture left to exercise this path");

  for (const [path, { hex }] of mono) {
    const [r, g, b] = hexChannels(hex);
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    assert.ok(spread <= 12, `${path}: ${hex} spans ${spread} — too colourful for mono`);
  }
});

function hexChannels(hex: string): [number, number, number] {
  const int = parseInt(hex.replace("#", ""), 16);
  return [(int >> 16) & 255, (int >> 8) & 255, int & 255];
}
