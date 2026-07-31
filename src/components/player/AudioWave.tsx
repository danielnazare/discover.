"use client";

import { useEffect, useRef } from "react";
import { BIN_COUNT, getAnalyser, readSpectrum } from "@/lib/player/analyser";

/**
 * The wave filling the lower half of the player pill — driven by the audio.
 *
 * Keeps the Figma's visual language exactly (vertical #AFAFAF→#363636 gradient at
 * 0.3 opacity, hairline stroke, fractal-noise grain) and replaces only the *shape*,
 * which is now redrawn each frame from the spectrum. At rest it falls back to the
 * designer's own path, so a paused player still looks like the mock.
 *
 * The path is written straight to the DOM in the animation loop. Going through
 * React state here would mean a reconciliation per frame for something that is
 * pure decoration.
 */

const W = 222.069;
const H = 56.3682;

/** The exact resting shape from Figma, used when nothing is playing. */
const RESTING_PATH =
  "M0 23.0579L3.33104 18.6165C6.66207 14.1751 13.5092 5.29236 20.1713 3.07167C26.8333 0.850976 33.6805 5.29236 40.3425 13.0648C47.1897 20.8372 53.8518 31.9406 60.5138 37.4924C67.361 43.0441 74.023 43.0441 80.6851 36.382C87.5322 29.72 94.1943 16.3958 100.856 11.9544C107.704 7.51305 114.366 11.9544 121.213 10.8441C127.875 9.73374 134.537 3.07167 141.384 0.850976C148.046 -1.36971 154.708 0.850976 161.555 6.4027C168.217 11.9544 174.879 20.8372 181.727 23.0579C188.389 25.2786 195.236 20.8372 201.898 16.3958C208.56 11.9544 215.407 7.51305 218.738 5.29236L222.069 3.07167V56.3682H218.738C215.407 56.3682 208.56 56.3682 201.898 56.3682C195.236 56.3682 188.389 56.3682 181.727 56.3682C174.879 56.3682 168.217 56.3682 161.555 56.3682C154.708 56.3682 148.046 56.3682 141.384 56.3682C134.537 56.3682 127.875 56.3682 121.213 56.3682C114.366 56.3682 107.704 56.3682 100.856 56.3682C94.1943 56.3682 87.5322 56.3682 80.6851 56.3682C74.023 56.3682 67.361 56.3682 60.5138 56.3682C53.8518 56.3682 47.1897 56.3682 40.3425 56.3682C33.6805 56.3682 26.8333 56.3682 20.1713 56.3682C13.5092 56.3682 6.66207 56.3682 3.33104 56.3682H0V56.3682Z";

/** Crest height at full amplitude, and the height the wave sits at in silence. */
const CREST = H * 0.82;
const FLOOR = H * 0.12;

/**
 * Builds a closed, filled area under a smooth curve through the bin values.
 *
 * Midpoint quadratics rather than one point per bin: with 28 straight segments the
 * wave reads as a sawtooth, and a spline through every sample overshoots into
 * spikes on percussive material.
 */
function pathFrom(values: number[]): string {
  const step = W / (values.length - 1);
  const y = (v: number) => H - (FLOOR + v * (CREST - FLOOR));

  let d = `M0 ${y(values[0]).toFixed(2)}`;
  for (let i = 1; i < values.length; i++) {
    const xPrev = (i - 1) * step;
    const x = i * step;
    const midX = (xPrev + x) / 2;
    d += ` Q${xPrev.toFixed(2)} ${y(values[i - 1]).toFixed(2)} ${midX.toFixed(2)} ${(
      (y(values[i - 1]) + y(values[i])) / 2
    ).toFixed(2)}`;
  }
  d += ` L${W.toFixed(2)} ${y(values[values.length - 1]).toFixed(2)} L${W.toFixed(2)} ${H} L0 ${H} Z`;
  return d;
}

export function AudioWave({
  id,
  playing,
  className,
}: {
  id: string;
  playing: boolean;
  className?: string;
}) {
  const fillRef = useRef<SVGPathElement>(null);
  const strokeRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    if (!playing) {
      // Return to the designer's shape when the music stops.
      fillRef.current?.setAttribute("d", RESTING_PATH);
      strokeRef.current?.setAttribute("d", RESTING_PATH);
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const raw = new Uint8Array(64);
    const values = new Array<number>(BIN_COUNT).fill(0);
    let frame = 0;

    function tick() {
      frame = requestAnimationFrame(tick);

      const analyser = getAnalyser();
      if (!analyser) return;

      readSpectrum(analyser, raw, values);
      const d = pathFrom(values);
      fillRef.current?.setAttribute("d", d);
      strokeRef.current?.setAttribute("d", d);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // `id`s must be unique per instance or the filter and gradient leak across
  // mounted copies.
  const filterId = `wave-noise-${id}`;
  const gradientId = `wave-grad-${id}`;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      fill="none"
      aria-hidden
      className={className}
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1="111.035"
          y1="6.90763"
          x2="111.035"
          y2="51.069"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#AFAFAF" />
          <stop offset="1" stopColor="#363636" />
        </linearGradient>
        <filter
          id={filterId}
          x="0"
          y="0"
          width={W}
          height={H}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="2 2"
            stitchTiles="stitch"
            numOctaves={3}
            seed={5687}
            result="noise"
          />
          <feColorMatrix in="noise" type="luminanceToAlpha" result="alphaNoise" />
          <feComponentTransfer in="alphaNoise" result="coloredNoise1">
            <feFuncA
              type="discrete"
              tableValues="1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 1 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0"
            />
          </feComponentTransfer>
          <feComposite operator="in" in2="SourceGraphic" in="coloredNoise1" result="noise1Clipped" />
          <feFlood floodColor="rgba(0, 0, 0, 0.25)" result="color1Flood" />
          <feComposite operator="in" in2="noise1Clipped" in="color1Flood" result="color1" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="color1" />
          </feMerge>
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        <path ref={fillRef} d={RESTING_PATH} fill={`url(#${gradientId})`} fillOpacity="0.3" />
        <path ref={strokeRef} d={RESTING_PATH} stroke="black" />
      </g>
    </svg>
  );
}
