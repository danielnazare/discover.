"use client";

import Link from "next/link";
import { PlayButton } from "@/components/player/PlayButton";
import { license } from "@/lib/licenses";
import { usePlayer } from "@/lib/player/store";
import { cn, formatDuration } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

/**
 * A list of tracks that share one playback queue: clicking any row sets the
 * whole list as the queue, so next/previous walk the list the user is looking at.
 */
export function TrackList({
  tracks,
  showArtist = true,
}: {
  tracks: TrackWithContext[];
  showArtist?: boolean;
}) {
  const currentId = usePlayer((s) => s.queue[s.index]?.id ?? null);

  if (!tracks.length) {
    return <p className="text-sm text-ink/70">Aucun morceau pour l&apos;instant.</p>;
  }

  return (
    <ul className="divide-y divide-ink/15">
      {tracks.map((track, i) => (
        <li
          key={track.id}
          className={cn(
            "flex items-center gap-4 py-3",
            currentId === track.id && "text-ink",
          )}
        >
          <span className="w-6 shrink-0 font-mono text-xs tabular-nums text-ink/50">
            {String(i + 1).padStart(2, "0")}
          </span>

          <PlayButton track={track} queue={tracks} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{track.title}</p>
            {showArtist && (
              <Link
                href={`/artistes/${track.artist.slug}`}
                className="text-xs text-ink/70 hover:text-ink"
              >
                {track.artist.name}
              </Link>
            )}
          </div>

          <span className="hidden font-mono text-[10px] uppercase tracking-wide text-ink/50 sm:block">
            {license(track.license).label}
          </span>

          <span className="w-10 shrink-0 text-right font-mono text-xs tabular-nums text-ink/50">
            {formatDuration(track.durationSec)}
          </span>
        </li>
      ))}
    </ul>
  );
}
