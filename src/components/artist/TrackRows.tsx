"use client";

import Image from "next/image";
import { usePlayer } from "@/lib/player/store";
import { SongsWaveIcon } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

/**
 * The Tracks block from `website.artistepage`.
 *
 * Laid out in three columns that fill top-to-bottom, each row a 48×72 stadium
 * thumbnail, the title, then the album name at a fixed 144px offset — the frame
 * does not right-align the album to the column edge, so neither do we.
 *
 * The playing row dims its thumbnail and pulses the wave glyph over it.
 */
export function TrackRows({ tracks }: { tracks: TrackWithContext[] }) {
  if (!tracks.length) {
    return <p className="font-light opacity-70">Aucun morceau publié pour l&apos;instant.</p>;
  }

  const columns = splitIntoColumns(tracks, COLUMN_COUNT);

  return (
    <div className="flex flex-wrap gap-10">
      {columns.map((column, i) => (
        /*
         * Fixed-width columns, not `flex-1`. The frame's columns are 397px and
         * must not stretch: a single column growing to the full measure would
         * fling the album name to the far edge, which is not the design.
         */
        <ul key={i} className="flex w-full max-w-[397px] flex-col">
          {column.map((track, j) => (
            <li key={track.id}>
              <TrackRow track={track} queue={tracks} />
              {/* Separators sit between rows only, per the frame. */}
              {j < column.length - 1 && (
                <hr className="border-0 border-t border-current opacity-20" />
              )}
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/** Three, per the frame. */
const COLUMN_COUNT = 3;

/**
 * Fills columns top-to-bottom rather than dealing round-robin, so reading order
 * down a column matches the catalogue order. Empty trailing columns are dropped
 * so a short list does not leave gaps in the flex row.
 *
 * Exported for tests.
 */
export function splitIntoColumns<T>(items: T[], count: number): T[][] {
  if (count < 1) return items.length ? [items] : [];
  const perColumn = Math.ceil(items.length / count);
  if (perColumn === 0) return [];

  return Array.from({ length: count }, (_, i) =>
    items.slice(i * perColumn, (i + 1) * perColumn),
  ).filter((column) => column.length > 0);
}

function TrackRow({ track, queue }: { track: TrackWithContext; queue: TrackWithContext[] }) {
  const isCurrent = usePlayer((s) => s.queue[s.index]?.id === track.id);
  const playing = usePlayer((s) => s.playing);
  const play = usePlayer((s) => s.play);
  const toggle = usePlayer((s) => s.toggle);

  const isPlaying = isCurrent && playing;
  const thumbnail = track.release?.coverUrl ?? track.artist.imageUrl;

  return (
    <button
      type="button"
      onClick={() => (isCurrent ? toggle() : play(track, queue))}
      aria-label={isPlaying ? `Mettre en pause ${track.title}` : `Écouter ${track.title}`}
      aria-pressed={isCurrent}
      className="group flex w-full items-center gap-6 py-[11px] text-left"
    >
      <span className="relative block h-[72px] w-12 shrink-0 overflow-hidden rounded-pill bg-card">
        {/* Album art where the track belongs to a release, the artist's
            portrait for standalone tracks. */}
        {thumbnail && (
          <Image
            src={thumbnail}
            alt=""
            fill
            sizes="48px"
            className={cn(
              "object-cover transition-opacity duration-300",
              isCurrent ? "opacity-40" : "group-hover:opacity-80",
            )}
          />
        )}

        {/*
         * The playing row is marked with the wave glyph over a dimmed thumbnail
         * rather than the reduced player pill: that pill already sits fixed at
         * the bottom of the screen, and showing a second identical one here read
         * as a duplicate.
         */}
        {isCurrent && (
          <span className="absolute inset-0 grid place-items-center">
            <SongsWaveIcon className={cn("size-6", isPlaying && "dc-wave-pulse")} />
          </span>
        )}
      </span>

      {/*
       * The frame's content spans 337px inside a 397px column — the album name
       * ends short of the column edge, with the separator running the full
       * width. Reproduced with an inner measure rather than a fixed 144px gap so
       * long titles truncate instead of shoving the album out.
       */}
      <span className="flex min-w-0 max-w-[337px] flex-1 items-center justify-between gap-6">
        <span className="min-w-0 truncate text-base">{track.title}</span>
        <span className="shrink-0 text-base opacity-90">
          {track.release?.title ?? "Single"}
        </span>
      </span>
    </button>
  );
}
