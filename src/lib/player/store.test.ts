import assert from "node:assert/strict";
import { test } from "vitest";
import { usePlayer } from "@/lib/player/store";
import { SEED_ARTISTS, SEED_TRACKS } from "@/data/seed";
import type { TrackWithContext } from "@/lib/types";

const artist = SEED_ARTISTS[0];
const tracks: TrackWithContext[] = SEED_TRACKS.slice(0, 3).map((t) => ({
  ...t,
  artist,
  release: null,
}));

/** Fresh store between tests — zustand stores are module singletons. */
function reset() {
  usePlayer.setState({
    queue: [],
    index: -1,
    playing: false,
    currentTime: 0,
    duration: 0,
    volume: 0.8,
    muted: false,
    repeat: "off",
    shuffled: false,
    error: null,
    pendingSeek: null,
  });
}

const s = () => usePlayer.getState();

test("play sets the queue and points at the clicked track", () => {
  reset();
  s().play(tracks[1], tracks);
  assert.equal(s().index, 1);
  assert.equal(s().queue.length, 3);
  assert.equal(s().playing, true);
});

test("play falls back to a solo queue when the track is absent from it", () => {
  reset();
  const orphan = { ...tracks[0], id: "trk_orphan" };
  s().play(orphan, tracks);
  assert.equal(s().queue.length, 1);
  assert.equal(s().queue[0].id, "trk_orphan");
  assert.equal(s().index, 0);
});

test("next advances and stops at the end when repeat is off", () => {
  reset();
  s().play(tracks[0], tracks);
  s().next();
  assert.equal(s().index, 1);
  s().next();
  assert.equal(s().index, 2);
  s().next();
  assert.equal(s().index, 2, "stays on the last track");
  assert.equal(s().playing, false, "playback stops instead of wrapping");
});

test("repeat all wraps from the last track to the first", () => {
  reset();
  s().play(tracks[2], tracks);
  usePlayer.setState({ repeat: "all" });
  s().next();
  assert.equal(s().index, 0);
  assert.equal(s().playing, true);
});

test("repeat one restarts the same track", () => {
  reset();
  s().play(tracks[1], tracks);
  usePlayer.setState({ repeat: "one", currentTime: 10 });
  s().next();
  assert.equal(s().index, 1);
  assert.equal(s().pendingSeek, 0);
  assert.equal(s().playing, true);
});

test("previous restarts mid-track but steps back near the start", () => {
  reset();
  s().play(tracks[1], tracks);

  usePlayer.setState({ currentTime: 12 });
  s().previous();
  assert.equal(s().index, 1, "mid-track previous restarts, does not step back");
  assert.equal(s().pendingSeek, 0);

  usePlayer.setState({ currentTime: 1 });
  s().previous();
  assert.equal(s().index, 0, "near the start it steps back");
});

test("previous wraps to the end of the queue from the first track", () => {
  reset();
  s().play(tracks[0], tracks);
  s().previous();
  assert.equal(s().index, tracks.length - 1);
});

test("seek clamps to the track duration", () => {
  reset();
  s().play(tracks[0], tracks);
  usePlayer.setState({ duration: 24 });

  s().seek(-5);
  assert.equal(s().currentTime, 0);

  s().seek(999);
  assert.equal(s().currentTime, 24);
});

test("transport actions are inert while the queue is empty", () => {
  reset();
  s().toggle();
  assert.equal(s().playing, false);
  s().next();
  s().previous();
  assert.equal(s().index, -1);
});

test("setVolume clamps and lifts mute", () => {
  reset();
  usePlayer.setState({ muted: true });
  s().setVolume(2);
  assert.equal(s().volume, 1);
  assert.equal(s().muted, false);
  s().setVolume(-1);
  assert.equal(s().volume, 0);
});

test("an engine error pauses playback", () => {
  reset();
  s().play(tracks[0], tracks);
  s()._setError("boom");
  assert.equal(s().playing, false);
  assert.equal(s().error, "boom");
});

test("shuffle never repeats the current track and never stops at the end", () => {
  reset();
  s().play(tracks[2], tracks); // start on the last track
  s().toggleShuffle();
  assert.equal(s().shuffled, true);

  // Run enough iterations that a biased or off-by-one pick would show up.
  const seen = new Set<number>();
  for (let i = 0; i < 60; i++) {
    const before = s().index;
    s().next();
    assert.notEqual(s().index, before, "must move off the current track");
    assert.equal(s().playing, true, "shuffle has no end to stop at");
    seen.add(s().index);
  }
  assert.equal(seen.size, tracks.length, "every track is reachable");
});

test("shuffle yields to repeat one", () => {
  reset();
  s().play(tracks[0], tracks);
  usePlayer.setState({ shuffled: true, repeat: "one" });
  s().next();
  assert.equal(s().index, 0);
});

test("a single-track queue cannot shuffle off itself", () => {
  reset();
  s().play(tracks[0], [tracks[0]]);
  usePlayer.setState({ shuffled: true });
  s().next();
  assert.equal(s().index, 0);
});

test("reaching the end of a track advances the queue", () => {
  reset();
  s().play(tracks[0], tracks);
  s()._handleEnded();
  assert.equal(s().index, 1);
});
