"use client";

import { Children, useState } from "react";
import {
  HANDOFF_CONTENT_DELAY_MS,
  HANDOFF_CONTENT_MS,
  HANDOFF_CONTENT_STAGGER_MS,
  useHandoff,
} from "@/lib/handoff";
import { SPRING_SOFT } from "@/lib/easing";

/**
 * The last beat: the page arrives section after section, while the banner is
 * still opening above it.
 *
 * Each section carries its own delay rather than the block arriving as one — a
 * single fade reads as a page loading, a cascade reads as a page being laid out.
 * The movement itself stays small on purpose: what the eye is following is the
 * pill becoming the banner, and anything emphatic here would compete with it.
 *
 * Reads the handoff store the same way `BannerReveal` does — once, during the
 * first render. Both mount in the same pass, so both see the value before either
 * effect clears it. Arriving any other way there is no card to have come from,
 * so the sections are simply there and nothing runs at all.
 */
export function PageReveal({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [arriving] = useState(() => useHandoff.getState().slug === slug);
  const [settled, setSettled] = useState(!arriving);

  return (
    <div
      /*
       * The opening pose is painted first and undone on the next frame. A ref
       * callback rather than an effect: it runs before paint, so the closed state
       * is never seen as a flash of the settled one.
       */
      ref={
        arriving && !settled
          ? (node) => {
              if (node) requestAnimationFrame(() => setSettled(true));
            }
          : undefined
      }
      className="flex flex-col gap-10"
    >
      {Children.toArray(children).map((child, i) => {
        const delay = HANDOFF_CONTENT_DELAY_MS + i * HANDOFF_CONTENT_STAGGER_MS;
        return (
          <div
            key={i}
            style={{
              opacity: settled ? 1 : 0,
              translate: settled ? undefined : "0 18px",
              transition: [
                `opacity ${HANDOFF_CONTENT_MS}ms ${delay}ms ${SPRING_SOFT.css}`,
                `translate ${HANDOFF_CONTENT_MS}ms ${delay}ms ${SPRING_SOFT.css}`,
              ].join(", "),
            }}
          >
            {child}
          </div>
        );
      })}
    </div>
  );
}
