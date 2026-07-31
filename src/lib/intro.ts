"use client";

import { create } from "zustand";

/**
 * Whether the intro has handed over to the site.
 *
 * The gallery's opening spin has to start as the preloader clears, not under it —
 * otherwise the whole animation plays behind a full-screen overlay and the visitor
 * arrives to a row that has already stopped. The preloader flips this as it begins
 * to fade, so the two movements overlap slightly instead of queueing.
 *
 * Set immediately when there is no preloader to wait for (a second visit in the
 * same tab, or reduced motion).
 */
type IntroStore = {
  ready: boolean;
  markReady(): void;
};

export const useIntro = create<IntroStore>((set) => ({
  ready: false,
  markReady: () => set({ ready: true }),
}));
