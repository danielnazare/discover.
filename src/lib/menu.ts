"use client";

import { create } from "zustand";

/**
 * Whether the menu panel is open.
 *
 * A store rather than local state because two components need it: the nav swaps
 * its right-hand cluster for `[close]`, and the panel itself renders elsewhere in
 * the tree.
 */
type MenuStore = {
  open: boolean;
  toggle(): void;
  close(): void;
};

export const useMenu = create<MenuStore>((set, get) => ({
  open: false,
  toggle: () => set({ open: !get().open }),
  close: () => set({ open: false }),
}));
