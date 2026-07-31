"use client";

import { useEffect } from "react";
import { create } from "zustand";
import type { Artist } from "@/lib/types";

/**
 * The artist a route declares for itself.
 *
 * The artist page floods with its artist's colour on arrival, before anything is
 * playing — so playback alone cannot decide the surface. This holds the route's
 * own claim; `useActiveSurface` resolves the precedence.
 */
type PageCategoryStore = {
  artist: Artist | null;
  set(artist: Artist | null): void;
};

export const usePageCategory = create<PageCategoryStore>((set) => ({
  artist: null,
  set: (artist) => set({ artist }),
}));

/**
 * Declares the current route's artist. Render from a page; clears on unmount so
 * leaving the route drops back to the resting surface.
 */
export function DeclareArtist({ artist }: { artist: Artist }) {
  const set = usePageCategory((s) => s.set);

  useEffect(() => {
    set(artist);
    return () => set(null);
  }, [artist, set]);

  return null;
}
