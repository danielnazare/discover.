"use client";

import { useEffect } from "react";
import { useActiveSurface } from "@/lib/surface";

/**
 * Writes the active surface colour onto the document root.
 *
 * Sets CSS custom properties rather than rendering a coloured wrapper, for two
 * reasons: the gallery cards' `mix-blend-luminosity` needs to blend against the
 * real page backdrop (a nested element would blend against the wrapper instead),
 * and the transition then belongs to `body` in one place.
 *
 * Renders nothing.
 */
export function SurfaceFlood() {
  const surface = useActiveSurface();

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--dc-surface", surface.color);
    root.style.setProperty("--dc-ink", surface.ink === "light" ? "#ffffff" : "#222222");
    root.style.setProperty(
      "--dc-ink-muted",
      surface.ink === "light" ? "rgb(255 255 255 / 0.55)" : "#888888",
    );
    // Note the transport pill is deliberately NOT touched: in the Figma it keeps
    // the same 0.6 scrim and the same dark icons on every surface. It is a light
    // island with its own ink, not part of the flood.
    root.dataset.ink = surface.ink;
  }, [surface]);

  return null;
}
