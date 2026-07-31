"use client";

/**
 * Web Audio graph over the single `<audio>` element, so the player's wave can
 * react to what is actually sounding.
 *
 * The delicate part: `createMediaElementSource` **reroutes** the element's output
 * into the graph. From that moment the element is silent unless the graph reaches
 * `destination` and the context is running. So the wiring here is
 * `source → analyser → destination` and nothing else, and the context is resumed
 * on every play. If any of it throws, we leave the element alone and the wave
 * falls back to its resting shape — losing an animation is acceptable, losing
 * audio is not.
 *
 * A module-level singleton because the browser allows exactly one
 * MediaElementSource per element, and the element itself is a singleton.
 */

type Graph = {
  ctx: AudioContext;
  analyser: AnalyserNode;
};

let graph: Graph | null = null;
/** Set once we know the graph cannot be built, so we stop retrying every play. */
let unavailable = false;

/** Bins across the pill. Small on purpose: this is a silhouette, not a spectrum. */
export const BIN_COUNT = 28;

export function attachAnalyser(element: HTMLAudioElement): AnalyserNode | null {
  if (graph) return graph.analyser;
  if (unavailable) return null;

  try {
    const Ctor = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error("no AudioContext");

    const ctx = new Ctor();
    const source = ctx.createMediaElementSource(element);
    const analyser = ctx.createAnalyser();

    // 64 usable bins from a 128-point FFT — enough shape, cheap to read every
    // frame. The smoothing is what turns a twitchy spectrum into a wave that
    // breathes with the music.
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.78;

    source.connect(analyser);
    analyser.connect(ctx.destination);

    graph = { ctx, analyser };
    return analyser;
  } catch {
    unavailable = true;
    return null;
  }
}

/**
 * Must be called on every play, not just the first: browsers suspend the context
 * when it is created outside a gesture and again when a tab is backgrounded, and
 * a suspended context means silence now that the element routes through it.
 */
export function resumeAnalyser(): void {
  if (!graph || graph.ctx.state === "running") return;
  void graph.ctx.resume().catch(() => {
    /* Nothing useful to do; the next play will try again. */
  });
}

export function getAnalyser(): AnalyserNode | null {
  return graph?.analyser ?? null;
}

/**
 * Reads the current spectrum into `out` as values in 0..1.
 *
 * Bins are spread with a mild curve rather than linearly: the top half of a
 * linear FFT is nearly always empty on music, which would flatten the right side
 * of the wave into a dead line.
 */
export function readSpectrum(analyser: AnalyserNode, raw: Uint8Array, out: number[]): void {
  analyser.getByteFrequencyData(raw as Uint8Array<ArrayBuffer>);

  const usable = Math.floor(raw.length * 0.7);
  for (let i = 0; i < out.length; i++) {
    const t = i / (out.length - 1);
    const from = Math.floor(usable * t ** 1.6);
    const to = Math.max(from + 1, Math.floor(usable * ((i + 1) / (out.length - 1)) ** 1.6));

    let sum = 0;
    for (let j = from; j < to && j < raw.length; j++) sum += raw[j];
    out[i] = sum / (to - from) / 255;
  }
}
