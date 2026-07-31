"use client";

import { useEffect } from "react";
import { create } from "zustand";

/**
 * Whether the current route is the listening view — the gallery, where the music
 * is the subject of the screen.
 *
 * The player behaves differently there: it keeps its full transport, because
 * that is what `website.playing` shows. Everywhere else it steps back and
 * minimises once you stop touching it.
 *
 * Declared by the view rather than matched against a pathname, so adding another
 * listening surface later is a one-line change in that view instead of a growing
 * list of routes inside the player.
 */
type ViewModeStore = {
  listening: boolean;
  set(listening: boolean): void;
};

export const useViewMode = create<ViewModeStore>((set) => ({
  listening: false,
  set: (listening) => set({ listening }),
}));

/** Render from a view that is a listening surface. Clears on unmount. */
export function DeclareListeningView() {
  const set = useViewMode((s) => s.set);

  useEffect(() => {
    set(true);
    return () => set(false);
  }, [set]);

  return null;
}
