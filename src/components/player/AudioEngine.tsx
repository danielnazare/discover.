"use client";

import { useEffect, useRef } from "react";
import { usePlayer } from "@/lib/player/store";
import { attachAnalyser, resumeAnalyser } from "@/lib/player/analyser";

/**
 * The only `<audio>` element in the application.
 *
 * Mounted once in the root layout, outside the route tree, so navigation never
 * unmounts it and playback survives page changes. It reconciles the browser's
 * media state against the store: the store declares intent, this listens and
 * obeys, then reports reality back.
 */
export function AudioEngine() {
  const ref = useRef<HTMLAudioElement>(null);

  const track = usePlayer((s) => s.queue[s.index] ?? null);
  const playing = usePlayer((s) => s.playing);
  const volume = usePlayer((s) => s.volume);
  const muted = usePlayer((s) => s.muted);
  const pendingSeek = usePlayer((s) => s.pendingSeek);

  const syncTime = usePlayer((s) => s._syncTime);
  const consumeSeek = usePlayer((s) => s._consumeSeek);
  const setError = usePlayer((s) => s._setError);
  const handleEnded = usePlayer((s) => s._handleEnded);

  const src = track?.audioUrl ?? null;

  // Load a new source only when the URL actually changes. Re-assigning `src`
  // with the same value restarts playback in Safari, which would make the
  // volume and seek effects below destructive.
  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;
    if (el.currentSrc && new URL(el.src, window.location.href).pathname === src) return;
    el.src = src;
    el.load();
  }, [src]);

  // Play/pause intent. `play()` rejects when the browser blocks autoplay or the
  // source is undecodable — surface that instead of leaving a stuck spinner.
  useEffect(() => {
    const el = ref.current;
    if (!el || !src) return;

    if (!playing) {
      el.pause();
      return;
    }

    /*
     * Build the analyser graph here rather than on mount: `play` is always the
     * result of a user gesture, which is the only moment an AudioContext is
     * allowed to start. Once the element routes through the graph, a suspended
     * context would mean silence — so resume on every play, not just the first.
     */
    attachAnalyser(el);
    resumeAnalyser();

    let cancelled = false;
    el.play().catch((err: unknown) => {
      if (cancelled) return;
      const name = err instanceof Error ? err.name : "";
      setError(
        name === "NotAllowedError"
          ? "Lecture bloquée par le navigateur — relance manuellement."
          : "Ce fichier audio n'a pas pu être lu.",
      );
    });
    return () => {
      cancelled = true;
    };
  }, [playing, src, setError]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.volume = volume;
  }, [volume]);

  useEffect(() => {
    const el = ref.current;
    if (el) el.muted = muted;
  }, [muted]);

  // Apply a UI-requested seek, then clear it so the same value can be
  // requested again later.
  useEffect(() => {
    const el = ref.current;
    if (!el || pendingSeek === null) return;
    el.currentTime = pendingSeek;
    consumeSeek();
  }, [pendingSeek, consumeSeek]);

  return (
    <audio
      ref={ref}
      preload="metadata"
      onTimeUpdate={(e) => {
        const el = e.currentTarget;
        syncTime(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0);
      }}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        syncTime(el.currentTime, Number.isFinite(el.duration) ? el.duration : 0);
      }}
      onEnded={handleEnded}
      onError={() => src && setError("Ce fichier audio n'a pas pu être chargé.")}
      // Not `hidden`: some browsers deprioritise media in hidden subtrees.
      className="sr-only"
    />
  );
}
