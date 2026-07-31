"use client";

import { create } from "zustand";
import type { TrackWithContext } from "@/lib/types";

/**
 * Playback state, owned here and nowhere else.
 *
 * This store holds *intent* (what should be playing, where in the track we
 * want to be). The single `<audio>` element in `AudioEngine` is the only thing
 * that touches the browser's media API, and it reconciles itself against this
 * state. Components never hold their own audio element — that is what keeps
 * playback alive across route changes.
 */

export type RepeatMode = "off" | "all" | "one";

type PlayerState = {
  /** Ordered playback queue. Empty means nothing has been played yet. */
  queue: TrackWithContext[];
  index: number;
  /** Intent, not reality: the engine may still be buffering. */
  playing: boolean;
  /** Seconds, mirrored from the audio element. */
  currentTime: number;
  /** Real duration once metadata loads; falls back to the catalogue value. */
  duration: number;
  volume: number;
  muted: boolean;
  repeat: RepeatMode;
  /**
   * When on, `next` jumps to a random other track instead of the following one,
   * and the queue no longer has an end to stop at.
   */
  shuffled: boolean;
  /** Set when the browser refuses to load or decode the current source. */
  error: string | null;

  /** A seek requested by the UI, awaiting the engine. Cleared once applied. */
  pendingSeek: number | null;
};

type PlayerActions = {
  /**
   * Start a track. Pass the surrounding list as `queue` so next/previous work
   * from wherever the click happened; omit it to play the track alone.
   */
  play(track: TrackWithContext, queue?: TrackWithContext[]): void;
  toggle(): void;
  pause(): void;
  resume(): void;
  next(): void;
  previous(): void;
  seek(seconds: number): void;
  setVolume(volume: number): void;
  toggleMuted(): void;
  cycleRepeat(): void;
  toggleShuffle(): void;

  /** Engine-only writes. Not for components. */
  _syncTime(currentTime: number, duration: number): void;
  _consumeSeek(): void;
  _setError(message: string | null): void;
  /** Called by the engine when the current source reaches its end. */
  _handleEnded(): void;
};

export type PlayerStore = PlayerState & PlayerActions;

const initial: PlayerState = {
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
};

/** Restarting counts as "previous" only in the first few seconds of a track. */
const RESTART_THRESHOLD_SEC = 3;

/** Picks an index other than `exclude`. Returns `exclude` if there is no choice. */
function randomOtherIndex(length: number, exclude: number): number {
  if (length <= 1) return exclude;
  const pick = Math.floor(Math.random() * (length - 1));
  // Shifting past `exclude` keeps the distribution uniform over the others
  // without retrying.
  return pick >= exclude ? pick + 1 : pick;
}

export const usePlayer = create<PlayerStore>((set, get) => ({
  ...initial,

  play(track, queue) {
    const candidate = queue?.length ? queue : [track];
    const found = candidate.findIndex((t) => t.id === track.id);

    // A track absent from the queue it was given would strand next/previous,
    // so play it alone rather than point the index at the wrong row.
    const list = found === -1 ? [track] : candidate;
    const index = found === -1 ? 0 : found;

    set({
      queue: list,
      index,
      playing: true,
      currentTime: 0,
      duration: track.durationSec,
      error: null,
      pendingSeek: null,
    });
  },

  toggle() {
    const { queue, playing } = get();
    if (!queue.length) return;
    set({ playing: !playing });
  },

  pause() {
    set({ playing: false });
  },

  resume() {
    if (get().queue.length) set({ playing: true });
  },

  next() {
    const { queue, index, repeat, shuffled } = get();
    if (!queue.length) return;

    if (repeat === "one") {
      set({ currentTime: 0, pendingSeek: 0, playing: true });
      return;
    }

    // Shuffling removes the notion of an end, so it never stops the queue.
    if (shuffled) {
      const target = randomOtherIndex(queue.length, index);
      set({
        index: target,
        currentTime: 0,
        duration: queue[target].durationSec,
        playing: true,
        error: null,
        pendingSeek: null,
      });
      return;
    }

    const last = index >= queue.length - 1;
    if (last && repeat === "off") {
      set({ playing: false, currentTime: 0, pendingSeek: 0 });
      return;
    }

    const nextIndex = last ? 0 : index + 1;
    set({
      index: nextIndex,
      currentTime: 0,
      duration: queue[nextIndex].durationSec,
      playing: true,
      error: null,
      pendingSeek: null,
    });
  },

  previous() {
    const { queue, index, currentTime } = get();
    if (!queue.length) return;

    // Mid-track, "previous" restarts — matching every other player.
    if (currentTime > RESTART_THRESHOLD_SEC) {
      set({ currentTime: 0, pendingSeek: 0 });
      return;
    }

    const prevIndex = index <= 0 ? queue.length - 1 : index - 1;
    set({
      index: prevIndex,
      currentTime: 0,
      duration: queue[prevIndex].durationSec,
      playing: true,
      error: null,
      pendingSeek: null,
    });
  },

  seek(seconds) {
    const clamped = Math.max(0, Math.min(seconds, get().duration || seconds));
    set({ currentTime: clamped, pendingSeek: clamped });
  },

  setVolume(volume) {
    set({ volume: Math.max(0, Math.min(1, volume)), muted: false });
  },

  toggleMuted() {
    set({ muted: !get().muted });
  },

  cycleRepeat() {
    const order: RepeatMode[] = ["off", "all", "one"];
    const current = order.indexOf(get().repeat);
    set({ repeat: order[(current + 1) % order.length] });
  },

  toggleShuffle() {
    set({ shuffled: !get().shuffled });
  },

  _syncTime(currentTime, duration) {
    set({ currentTime, duration: duration || get().duration });
  },

  _consumeSeek() {
    set({ pendingSeek: null });
  },

  _setError(message) {
    set({ error: message, playing: message ? false : get().playing });
  },

  _handleEnded() {
    get().next();
  },
}));

/** The track currently loaded, or `null` when the queue is empty. */
export function useCurrentTrack(): TrackWithContext | null {
  return usePlayer((s) => s.queue[s.index] ?? null);
}

/** True when this specific track is the one loaded and actively playing. */
export function useIsTrackPlaying(trackId: string): boolean {
  return usePlayer((s) => s.playing && s.queue[s.index]?.id === trackId);
}
