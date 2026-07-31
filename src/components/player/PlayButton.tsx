"use client";

import { usePlayer } from "@/lib/player/store";
import { cn } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

type Props = {
  track: TrackWithContext;
  /** The list this track was clicked from, so next/previous follow context. */
  queue?: TrackWithContext[];
  size?: "sm" | "lg";
  className?: string;
};

/**
 * Play/pause toggle for one track. Reads whether *this* track is the loaded one
 * so a second click pauses instead of restarting.
 */
export function PlayButton({ track, queue, size = "sm", className }: Props) {
  const isCurrent = usePlayer((s) => s.queue[s.index]?.id === track.id);
  const playing = usePlayer((s) => s.playing);
  const play = usePlayer((s) => s.play);
  const toggle = usePlayer((s) => s.toggle);

  const isPlaying = isCurrent && playing;

  return (
    <button
      type="button"
      onClick={() => (isCurrent ? toggle() : play(track, queue))}
      aria-label={isPlaying ? `Mettre en pause ${track.title}` : `Écouter ${track.title}`}
      className={cn(
        "grid shrink-0 place-items-center rounded-full transition-colors",
        isCurrent ? "bg-ink text-surface" : "bg-ink/10 text-ink hover:bg-ink/20",
        size === "lg" ? "size-14" : "size-10",
        className,
      )}
    >
      {isPlaying ? (
        <PauseIcon className={size === "lg" ? "size-5" : "size-4"} />
      ) : (
        <PlayIcon className={size === "lg" ? "size-5" : "size-4"} />
      )}
    </button>
  );
}

export function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      {/* Nudged right by 1 unit: a triangle centred on its bounding box reads
          off-centre inside a circle. */}
      <path d="M9 5.5l10 6.5-10 6.5z" />
    </svg>
  );
}

export function PauseIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  );
}
