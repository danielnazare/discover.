"use client";

import { useEffect, useState } from "react";
import {
  HANDOFF_H,
  HANDOFF_OPEN_MS,
  HANDOFF_W,
  useHandoff,
} from "@/lib/handoff";
import { SPRING_OPEN } from "@/lib/easing";

/**
 * The second beat of the handoff: the banner opens from the box the playing
 * card just collapsed into.
 *
 * It starts at the card's width, centred, at the banner's own height — the exact
 * rectangle left behind on the previous screen — and widens to fill. Because
 * both sides agree on that box, the navigation cuts between two identical
 * shapes and the movement reads as one continuous object rather than a page
 * replacing another. See `@/lib/handoff`.
 *
 * Only when arriving that way. Landing here from a link, a reload or the artist
 * list, there is no card to have come from, so the banner is simply there.
 */
export function BannerReveal({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  /*
   * The store is read once, during the first render, rather than subscribed to.
   *
   * A handover is a fact about how this page was entered, not a value that
   * changes while it is open — and subscribing would collapse the banner again
   * the moment the store is cleared below.
   *
   * Safe against hydration despite reading mutable state: arriving by handover
   * means a client-side navigation, where this subtree is never server-rendered
   * to begin with. On a cold load the store is null on both sides, so both agree
   * on `false`.
   */
  const [opening, setOpening] = useState(() => useHandoff.getState().slug === slug);
  const clear = useHandoff((s) => s.clear);

  useEffect(() => {
    if (!opening) return;
    clear();
    // Opened on the next frame, so the browser has the closed box to leave from.
    // Inside the callback rather than in the effect body: a synchronous setState
    // here would render twice before painting and the closed box would never be
    // seen, which is the whole point of it.
    const raf = requestAnimationFrame(() => setOpening(false));
    return () => cancelAnimationFrame(raf);
  }, [opening, clear]);

  return (
    <div
      style={{
        width: opening ? HANDOFF_W : "100%",
        height: HANDOFF_H,
        marginInline: "auto",
        transition: `width ${HANDOFF_OPEN_MS}ms ${SPRING_OPEN.css}`,
      }}
      className="relative overflow-hidden rounded-pill"
    >
      {children}
    </div>
  );
}
