"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { usePlayer } from "@/lib/player/store";
import { useViewMode } from "@/lib/player/viewMode";
import {
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  ShuffleIcon,
  SongsWaveIcon,
  VolumeIcon,
} from "@/components/icons";
import { AudioWave } from "@/components/player/AudioWave";
import { cn, formatDuration } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

/**
 * The player, in the four states of Daniel's component sheet.
 *
 * Once a track exists the pill keeps its artwork and volume, playing or paused —
 * the transport-only pill on the sheet is the arrival state, before anything has
 * been launched, which in practice never renders because the player itself only
 * appears with a track.
 *
 * Everything else is revealed by **hover**, never by clicking:
 *
 *   approach the progress bar  the transport blurs back and the timecodes rise
 *   approach the volume icon   the volume track unfolds leftward out of it
 *
 * `mini` still needs all three of: something playing, a route that is not the
 * listening view, and the player left alone for a moment. Touching it — pointer
 * or keyboard — brings the controls straight back.
 */

const MINI_W = 112;
/**
 * The pill once a track exists. Artwork and volume stay put whether or not the
 * music is running — losing them on pause was the wrong reading of the sheet.
 */
const OPEN_W = 348;
/** How far the volume slider pushes the pill open. */
const VOLUME_W = 84;

/** How long the player waits before stepping out of the way. */
const IDLE_MS = 3500;

export function PlayerBar() {
  const track = usePlayer((s) => s.queue[s.index] ?? null);
  const playing = usePlayer((s) => s.playing);
  const listening = useViewMode((s) => s.listening);

  /** Pointer or keyboard attention on the player. Lives here so it survives the
      remount below. */
  const [engaged, setEngaged] = useState(false);

  if (!track) return null;

  return (
    <PlayerPill
      // Remounting on a track or play/pause change resets the idle countdown
      // without ever calling setState from an effect body — the timer below is
      // then the only thing that can minimise the pill.
      key={`${track.id}:${playing}`}
      track={track}
      playing={playing}
      canReduce={playing && !listening}
      engaged={engaged}
      onEngagedChange={setEngaged}
    />
  );
}

function PlayerPill({
  track,
  playing,
  canReduce,
  engaged,
  onEngagedChange,
}: {
  track: TrackWithContext;
  playing: boolean;
  canReduce: boolean;
  engaged: boolean;
  onEngagedChange: (value: boolean) => void;
}) {
  const repeat = usePlayer((s) => s.repeat);
  const shuffled = usePlayer((s) => s.shuffled);
  const muted = usePlayer((s) => s.muted);
  const volume = usePlayer((s) => s.volume);
  const error = usePlayer((s) => s.error);
  const currentTime = usePlayer((s) => s.currentTime);
  const duration = usePlayer((s) => s.duration);

  const toggle = usePlayer((s) => s.toggle);
  const next = usePlayer((s) => s.next);
  const previous = usePlayer((s) => s.previous);
  const cycleRepeat = usePlayer((s) => s.cycleRepeat);
  const toggleShuffle = usePlayer((s) => s.toggleShuffle);
  const toggleMuted = usePlayer((s) => s.toggleMuted);
  const setVolume = usePlayer((s) => s.setVolume);
  const seek = usePlayer((s) => s.seek);

  const [idle, setIdle] = useState(false);
  /** Hovering the progress row — this is what raises the timecodes. */
  const [overProgress, setOverProgress] = useState(false);
  /** Mid-drag, so the timecodes hold even if the pointer wanders off the row. */
  const [dragging, setDragging] = useState(false);
  const [overVolume, setOverVolume] = useState(false);

  useEffect(() => {
    if (!canReduce || engaged) return;
    const t = setTimeout(() => setIdle(true), IDLE_MS);
    return () => clearTimeout(t);
  }, [canReduce, engaged]);

  // A drag can end anywhere, so the release is caught on the window rather than
  // on the control — letting go outside the pill must still end the drag.
  useEffect(() => {
    if (!dragging) return;
    const end = () => setDragging(false);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [dragging]);

  // Derived, not stored: attention and playback state override the countdown
  // immediately, and there is nothing to reset.
  const mini = canReduce && idle && !engaged;
  /** Timecodes come up on hover, not on click. */
  const showTimes = !mini && (overProgress || dragging);
  const volumeOpen = !mini && overVolume;

  const width = mini ? MINI_W : OPEN_W + (volumeOpen ? VOLUME_W : 0);

  const artwork = track.release?.coverUrl ?? track.artist.imageUrl;

  const artistHref = `/artistes/${track.artist.slug}`;
  /** Already there — the name stays plain rather than linking to this page. */
  const onArtistPage = usePathname() === artistHref;

  return (
    <div className="fixed bottom-[47px] left-1/2 z-40 flex -translate-x-1/2 flex-col items-center gap-6 p-4 text-ink">
      {/*
       * The pill keeps its own ink on every surface — in the Figma the icons stay
       * #222 on teal and on oxblood alike, because they sit on a light scrim
       * rather than on the flooded page. Only the caption below follows the
       * page's ink.
       */}
      <div
        onPointerEnter={() => onEngagedChange(true)}
        onPointerLeave={() => onEngagedChange(false)}
        // Capture, so tabbing into any control below expands the pill first.
        onFocusCapture={() => onEngagedChange(true)}
        onBlurCapture={() => onEngagedChange(false)}
        style={{ width, backgroundColor: "var(--dc-player-fill)" }}
        className={cn(
          "dc-glass relative flex h-[72px] items-center justify-center overflow-hidden rounded-pill border",
          "transition-[width,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "[--dc-ink:#222222] [--dc-ink-muted:#888888]",
          // The violet hairline belongs to the reduced form only.
          mini ? "border-[#795EFF]" : "border-transparent",
        )}
      >
        {/* ---- Mini: the wave, driven by the audio ---- */}
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 grid place-items-center transition-opacity duration-300",
            mini ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <AudioWave
            id={track.id}
            playing={playing}
            className="absolute bottom-[-1px] left-0 h-[56.368px] w-[222px]"
          />
          <SongsWaveIcon className="relative size-8 text-ink" />
        </span>

        {/* ---- Timecodes, revealed while scrubbing ---- */}
        <div
          aria-hidden
          className={cn(
            // `text-ink` must be set here, not inherited: the outer container
            // resolved that variable against the page's ink, and inheritance
            // passes the resolved colour, not the variable. Without this the
            // timecodes come out white on a dark surface.
            "absolute inset-x-5 top-[22px] flex justify-between text-ink font-mono text-sm tabular-nums transition-opacity duration-200",
            showTimes ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        >
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(duration)}</span>
        </div>

        {/* ---- Controls ---- */}
        <div
          className={cn(
            "absolute inset-0 flex items-center transition-[opacity,filter] duration-300",
            mini && "pointer-events-none opacity-0",
            // The sheet blurs the transport back while the times are up, so the
            // row you are not using recedes instead of disappearing.
            showTimes && "pointer-events-none opacity-40 blur-[6px]",
          )}
        >
          {/* Artwork — only once something is actually playing, per the sheet. */}
          <span
            className={cn(
              "relative ml-5 size-8 shrink-0 overflow-hidden rounded-lg bg-card",
              // Steps aside for the left timecode rather than sitting blurred
              // underneath it, which read as a smudge.
              "transition-opacity duration-200",
              showTimes && "opacity-0",
            )}
          >
            {artwork && (
              <Image src={artwork} alt="" fill sizes="32px" className="object-cover" />
            )}
          </span>

          <div className="flex flex-1 items-center justify-center gap-6">
            <IconButton
              onClick={cycleRepeat}
              label={
                repeat === "off"
                  ? "Activer la répétition"
                  : repeat === "all"
                    ? "Répéter la file — passer à ce morceau seul"
                    : "Désactiver la répétition"
              }
              active={repeat !== "off"}
            >
              <RepeatIcon className="size-4" />
              {repeat === "one" && (
                <span className="absolute -top-0.5 -right-1 text-[9px] font-semibold leading-none">
                  1
                </span>
              )}
            </IconButton>

            <div className="flex items-center gap-2">
              <IconButton onClick={previous} label="Morceau précédent" active>
                <BackwardIcon className="size-6" />
              </IconButton>

              <IconButton onClick={toggle} label={playing ? "Pause" : "Lecture"} active>
                {playing ? <PauseIcon className="size-8" /> : <PlayIcon className="size-8" />}
              </IconButton>

              <IconButton onClick={next} label="Morceau suivant" active>
                <ForwardIcon className="size-6" />
              </IconButton>
            </div>

            <IconButton
              onClick={toggleShuffle}
              label={shuffled ? "Désactiver la lecture aléatoire" : "Lecture aléatoire"}
              active={shuffled}
            >
              <ShuffleIcon className="size-4" />
            </IconButton>
          </div>

          {/*
           * Volume. The slider opens leftward out of the icon on hover — the icon
           * holds its place at the end of the row and the track grows away from
           * it, so the gesture reads as the control unfolding rather than the row
           * rearranging itself.
           */}
          <span
            className="mr-5 flex shrink-0 items-center gap-3"
            onPointerEnter={() => setOverVolume(true)}
            onPointerLeave={() => setOverVolume(false)}
            onFocusCapture={() => setOverVolume(true)}
            onBlurCapture={() => setOverVolume(false)}
          >
            <VolumeSlider open={volumeOpen} volume={muted ? 0 : volume} onChange={setVolume} />
            <IconButton
              onClick={toggleMuted}
              label={muted ? "Rétablir le son" : "Couper le son"}
              active
            >
              <VolumeIcon muted={muted} className="size-6" />
            </IconButton>
          </span>
        </div>

        {/* ---- Progress ---- */}
        <Scrubber
          currentTime={currentTime}
          duration={duration}
          onSeek={seek}
          onHoverChange={setOverProgress}
          onDragStart={() => setDragging(true)}
          visible={!mini}
        />
      </div>

      {/*
       * Named only when the controls are up, per the frames — the reduced pill is
       * silent. Kept mounted so the fade has something to fade, and so screen
       * readers still announce a track change.
       *
       * The artist's name is the way into their page. Nothing else on the site
       * leads there: the gallery card is a play target with the pointer replaced
       * by a play cursor, so a second affordance on it would fight the design.
       * Here the name is already on screen, on every route, for whoever is
       * playing — "who is this?" is one click on the word you are reading.
       *
       * Hovering the caption counts as attention on the player, like the pill
       * itself: without that the idle timer would fade the link out from under a
       * pointer on its way to it.
       */}
      <p
        onPointerEnter={() => onEngagedChange(true)}
        onPointerLeave={() => onEngagedChange(false)}
        onFocusCapture={() => onEngagedChange(true)}
        onBlurCapture={() => onEngagedChange(false)}
        className={cn(
          "text-sm font-light transition-opacity duration-300",
          mini ? "pointer-events-none opacity-0" : "opacity-100",
        )}
      >
        {onArtistPage ? (
          <span aria-current="page">{track.artist.name}</span>
        ) : (
          <Link
            href={artistHref}
            // Faded rule rather than a hover-only one: the whole point is that
            // this path be findable. Same idiom as the links on the artist page.
            className="underline decoration-current/30 underline-offset-4 transition-[text-decoration-color] hover:decoration-current"
            aria-label={`Page de ${track.artist.name}`}
            // An invisible caption must not be a tab stop.
            tabIndex={mini ? -1 : 0}
          >
            {track.artist.name}
          </Link>
        )}
        {track.release?.title ? ` • ${track.release.title}` : ""}
        {` • ${track.title}`}
      </p>

      {error && (
        <p role="alert" className="text-sm font-light opacity-80">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The progress bar, measured off the sheet: a 2px line 54px down from the pill's
 * top, dark for the elapsed part and mid-grey for the rest.
 *
 * A range input rather than a styled div, because it brings keyboard seeking,
 * screen-reader semantics and drag handling with it. The thumb is hidden — the
 * design has none — but the control stays fully operable.
 */
function Scrubber({
  currentTime,
  duration,
  onSeek,
  onHoverChange,
  onDragStart,
  visible,
}: {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  onHoverChange: (over: boolean) => void;
  onDragStart: () => void;
  visible: boolean;
}) {
  // Before metadata loads, duration is 0 — a max of 0 would be a dead control,
  // so fall back and keep the fill at zero.
  const max = duration || 100;
  const progress = duration ? Math.min(1, currentTime / duration) * 100 : 0;

  return (
    /*
     * The 2px line is far too thin to aim at, so the hover and hit area is a 20px
     * band around it. That band is also what raises the timecodes, which is why
     * it has to be generous: the reveal should happen when you approach the bar,
     * not when you land exactly on two pixels.
     */
    <div
      onPointerEnter={() => onHoverChange(true)}
      onPointerLeave={() => onHoverChange(false)}
      className={cn(
        "absolute left-[85px] right-[92px] top-[45px] flex h-5 items-center transition-opacity duration-300",
        visible ? "opacity-100" : "pointer-events-none opacity-0",
      )}
    >
      <input
        type="range"
        min={0}
        max={max}
        step={0.1}
        value={Math.min(currentTime, max)}
        onChange={(e) => onSeek(Number(e.target.value))}
        onPointerDown={onDragStart}
        onFocus={() => onHoverChange(true)}
        onBlur={() => onHoverChange(false)}
        aria-label="Position dans le morceau"
        className={cn(
          "h-[2px] w-full cursor-pointer appearance-none rounded-full",
          "[&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none",
          "[&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:border-0",
        )}
        style={{
          background: `linear-gradient(to right, #222222 ${progress}%, rgb(142 142 142 / 0.55) ${progress}%)`,
        }}
      />
    </div>
  );
}

/**
 * The volume track, which unfolds leftward from the speaker icon on hover.
 *
 * Width animates from zero rather than the element mounting, so the opening is a
 * single continuous movement in step with the pill widening around it.
 */
function VolumeSlider({
  open,
  volume,
  onChange,
}: {
  open: boolean;
  volume: number;
  onChange: (volume: number) => void;
}) {
  const percent = Math.round(volume * 100);

  return (
    <span
      style={{ width: open ? 72 : 0 }}
      className="block overflow-hidden transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      <input
        type="range"
        min={0}
        max={100}
        value={percent}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        aria-label="Volume"
        // Out of the tab order while closed: an invisible zero-width control
        // should not be a stop on the way to the next button.
        tabIndex={open ? 0 : -1}
        className={cn(
          "h-[2px] w-[72px] cursor-pointer appearance-none rounded-full",
          "[&::-webkit-slider-thumb]:size-3 [&::-webkit-slider-thumb]:appearance-none",
          "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#222222]",
          "[&::-moz-range-thumb]:size-3 [&::-moz-range-thumb]:appearance-none",
          "[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[#222222]",
        )}
        style={{
          background: `linear-gradient(to right, #222222 ${percent}%, rgb(142 142 142 / 0.55) ${percent}%)`,
        }}
      />
    </span>
  );
}

/**
 * `active` selects between the design's two ink weights: primary transport is
 * full-strength, the repeat and shuffle accents are muted until switched on.
 */
function IconButton({
  onClick,
  label,
  active,
  children,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={cn(
        "relative grid place-items-center transition-[color,scale] duration-150",
        "active:scale-90",
        active ? "text-ink" : "text-ink-muted hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}
