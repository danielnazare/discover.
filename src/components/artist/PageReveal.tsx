"use client";

import { useState } from "react";
import {
  HANDOFF_CONTENT_DELAY_MS,
  HANDOFF_CONTENT_MS,
  useHandoff,
} from "@/lib/handoff";
import { EASE_CSS } from "@/lib/easing";

/**
 * The last beat: everything below the banner arrives while the banner is still
 * opening.
 *
 * Deliberately a plain fade and a short rise, not a second piece of
 * choreography. The movement the eye is following is the pill becoming the
 * banner; anything competing with it here would break the illusion that one
 * object travelled between two pages.
 *
 * Reads the handoff store the same way `BannerReveal` does — once, during the
 * first render. Both mount in the same pass, so both see the value before either
 * effect clears it.
 */
export function PageReveal({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [arriving] = useState(() => useHandoff.getState().slug === slug);
  const [settled, setSettled] = useState(!arriving);

  return (
    <div
      // A transition rather than an animation, so a cold load renders the final
      // state on the server and nothing has to run at all.
      ref={
        arriving
          ? (node) => {
              if (node && !settled) requestAnimationFrame(() => setSettled(true));
            }
          : undefined
      }
      style={{
        opacity: settled ? 1 : 0,
        transform: settled ? "none" : "translateY(12px)",
        transition: `opacity ${HANDOFF_CONTENT_MS}ms ${HANDOFF_CONTENT_DELAY_MS}ms ${EASE_CSS}, transform ${HANDOFF_CONTENT_MS}ms ${HANDOFF_CONTENT_DELAY_MS}ms ${EASE_CSS}`,
      }}
      className="flex flex-col gap-10"
    >
      {children}
    </div>
  );
}
