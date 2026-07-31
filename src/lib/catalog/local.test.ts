import assert from "node:assert/strict";
import { test } from "vitest";
import { localCatalog } from "@/lib/catalog/local";
import { DISCOVERY_LISTENER_CEILING, isUnderexposed } from "@/lib/catalog/driver";
import { SEED_ARTISTS } from "@/data/seed";

test("every listed track carries a published artist", async () => {
  const tracks = await localCatalog.listTracks();
  assert.ok(tracks.length > 0);
  for (const track of tracks) {
    assert.equal(track.artist.id, track.artistId);
    assert.equal(track.artist.status, "published");
  }
});

test("listed artists all sit under the discovery ceiling", async () => {
  const artists = await localCatalog.listArtists();
  assert.ok(artists.length > 0);
  for (const artist of artists) {
    assert.ok(isUnderexposed(artist), `${artist.name} should be under the ceiling`);
  }
});

test("an artist over the ceiling drops out of listings but keeps their page", async () => {
  const target = SEED_ARTISTS[0];
  const original = target.discovery.listenersEstimate;
  target.discovery.listenersEstimate = DISCOVERY_LISTENER_CEILING + 1;

  try {
    const listed = await localCatalog.listArtists();
    assert.equal(
      listed.some((a) => a.id === target.id),
      false,
      "should no longer be promoted",
    );

    const page = await localCatalog.getArtistBySlug(target.slug);
    assert.ok(page, "their page must still resolve");
  } finally {
    target.discovery.listenersEstimate = original;
  }
});

test("spotlighted filter narrows to editorial picks", async () => {
  const all = await localCatalog.listArtists();
  const picks = await localCatalog.listArtists({ spotlighted: true });
  assert.ok(picks.length > 0);
  assert.ok(picks.length < all.length);
  assert.ok(picks.every((a) => a.discovery.spotlighted));
});

test("artists are listed newest first", async () => {
  const artists = await localCatalog.listArtists();
  const dates = artists.map((a) => a.discovery.addedAt);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("tag filter matches tracks and counts are ordered by frequency", async () => {
  const tags = await localCatalog.listTags();
  assert.ok(tags.length > 0);

  const counts = tags.map((t) => t.count);
  assert.deepEqual(counts, [...counts].sort((a, b) => b - a));

  const [first] = tags;
  const filtered = await localCatalog.listTracks({ tag: first.tag });
  assert.equal(filtered.length, first.count);
  assert.ok(filtered.every((t) => t.tags.includes(first.tag)));
});

test("unknown slug resolves to null rather than throwing", async () => {
  assert.equal(await localCatalog.getArtistBySlug("nope-does-not-exist"), null);
  assert.equal(await localCatalog.getTrackById("trk_nope"), null);
});

test("limit truncates results", async () => {
  const tracks = await localCatalog.listTracks({ limit: 2 });
  assert.equal(tracks.length, 2);
});

test("tracks by artist only return that artist's work", async () => {
  const artist = SEED_ARTISTS[0];
  const tracks = await localCatalog.listTracksByArtist(artist.id);
  assert.ok(tracks.length > 0);
  assert.ok(tracks.every((t) => t.artistId === artist.id));
});
