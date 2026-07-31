"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
import { HANDOFF_NAV_MS, useHandoff } from "@/lib/handoff";
import { cn, formatDuration } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

/**
 * The player, from the `player` component set — Figma node 11:2.
 *
 * That set supersedes the older `player:fixed` arrangement the first pass was
 * built from (a 240×72 pill with the caption floating underneath it). The
 * redesign is 368 wide, puts the caption *inside* the pill, and — the reason
 * this file was rewritten — builds the scrubbing state on a completely
 * different mechanism.
 *
 * **The scrubbing state is a sheet of glass, not a filter.** The first pass read
 * Variant5 as "fade and blur the transport back", and applied `opacity: .4` and
 * `blur(6px)` to the controls themselves. What the frame actually contains is a
 * separate 368×80 frame laid *over* the transport, filled white at 5% with a
 * 24px background blur. The controls underneath are untouched: they read as soft
 * because you are looking at them through frosted glass, not because they were
 * dimmed. That is why the middle of the pill keeps its dark value in the frame
 * while a dimmed version goes uniformly pale.
 *
 * Everything else follows the same three rules as before: the pill keeps its own
 * ink on every surface, hover reveals rather than clicks, and `mini` needs all
 * of something playing, a route that is not the listening view, and a moment of
 * being left alone.
 */

/* ---- Geometry, straight off the component set -------------------------- */

/** Variant4 / Variant5. */
const PILL_W = 368;
const PILL_H = 101;
/** Variant3. */
const MINI_W = 112;
const MINI_H = 64;

/**
 * How far the volume slider pushes the pill open — an interaction the static
 * frames do not cover, so the width beyond 368 is ours, not the file's.
 *
 * The track plus the 8px gap that separates it from the icon. Sized so the open
 * slider still ends 40 from the right edge, the inset the frame gives every other
 * element.
 */
const VOLUME_TRACK_W = 72;
const VOLUME_W = VOLUME_TRACK_W + 8;

/**
 * The transport row sits at y=20 at rest and drops to y=34 while scrubbing.
 * It is the only thing that moves between the two variants.
 */
const TRANSPORT_TOP = 20;
const TRANSPORT_TOP_SCRUB = 34;

/**
 * How soft the transport goes under the sheet.
 *
 * In the frame this is not a property of the controls at all — the sheet's
 * background blur does it. CSS cannot reproduce that here: an element with
 * `backdrop-filter` establishes a *backdrop root*, and a descendant's
 * `backdrop-filter` only ever sees what is behind that root. The pill already
 * carries `.dc-glass`, so the sheet's own blur reaches the page behind the pill
 * and skips everything painted in between — the transport included. Measured:
 * raising the sheet from 24px to 72px changed the render not at all.
 *
 * So the softening is applied to the transport directly. The value was matched
 * against the frame's own render rather than converted: 12 (the usual halving of
 * Figma's radius) smears the three controls into one cloud, while the frame
 * keeps them as separate soft shapes. 6 reproduces that.
 *
 * What is deliberately NOT carried over from the first pass is the opacity drop.
 * The frame keeps the controls at full strength — dimming them to 0.4 is what
 * made the old state read as switched-off rather than as seen-through-glass.
 */
const TRANSPORT_BLUR = 6;

/** The progress line, in its two geometries. Both have round caps. */
const LINE_REST = { left: 96, top: 60, width: 176, height: 2 };
const LINE_SCRUB = { left: 40, top: 62, width: 288, height: 5 };

/**
 * The line is 2px at rest — far too thin to aim at — so the column is this tall
 * around it until the timeline takes over, and no taller. Any more and it would
 * reach the controls it shares a column with.
 */
const GRAB_BAND = 20;

/** The two inks every bar in the player is drawn with — `Line 1` and `Line 2`. */
const BAR_TRACK = "#CDCDCD";
const BAR_FILL = "#000000";

/** Timecodes: y=40, inset 40 from each edge, Archivo Light 13. */
const TIMES_TOP = 40;
const TIMES_INSET = 40;

/** The caption, inside the pill: y=68, Archivo Light 12. */
const CAPTION_TOP = 68;

/** How long the player waits before stepping out of the way. */
const IDLE_MS = 3500;

/**
 * How long the pointer has to rest on the line before Variant5 comes up.
 *
 * Without it the state fires on contact, so brushing the bar on the way past
 * would clear the controls away for no reason. A quarter of a second is longer
 * than a crossing and shorter than an intention.
 */
const SCRUB_DELAY_MS = 250;

const EASE = "cubic-bezier(0.22,1,0.36,1)";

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
  /** Hovering the progress row — this is what raises the sheet. */
  const [overProgress, setOverProgress] = useState(false);
  /** Mid-drag, so the sheet holds even if the pointer wanders off the row. */
  const [dragging, setDragging] = useState(false);
  const [overVolume, setOverVolume] = useState(false);
  /**
   * The delay before the timeline takes over. Cleared the moment the pointer
   * leaves, so a crossing never resolves into a state change.
   */
  const scrubTimer = useRef<number | null>(null);
  const cancelScrub = () => {
    if (scrubTimer.current !== null) window.clearTimeout(scrubTimer.current);
    scrubTimer.current = null;
  };
  const armScrub = () => {
    cancelScrub();
    scrubTimer.current = window.setTimeout(() => setOverProgress(true), SCRUB_DELAY_MS);
  };
  const disarmScrub = () => {
    cancelScrub();
    setOverProgress(false);
  };
  useEffect(() => cancelScrub, []);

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
  /**
   * Variant5. The sheet comes up on hover, not on click — anywhere on the pill,
   * except while a control is being aimed at. A drag outranks everything: once
   * you have the bar, wandering off it must not drop the state.
   */
  const scrubbing = !mini && (dragging || overProgress);
  const volumeOpen = !mini && overVolume && !scrubbing;

  const width = mini ? MINI_W : PILL_W + (volumeOpen ? VOLUME_W : 0);
  const height = mini ? MINI_H : PILL_H;

  const artwork = track.release?.coverUrl ?? track.artist.imageUrl;
  const artistHref = `/artistes/${track.artist.slug}`;

  const router = useRouter();
  const beginHandoff = useHandoff((s) => s.begin);

  /**
   * Hold the navigation while the gallery empties around the playing card and
   * that card falls to the banner's height.
   *
   * The delay is the first half of the movement — without it the gallery unmounts
   * instantly and there is nothing to clear or to fall. Modified clicks and any
   * form of open-in-new-tab are left entirely alone, and if there is no gallery on
   * screen the store simply has nobody listening and the wait is half a second.
   */
  const handOff = (e: React.MouseEvent, slug: string, href: string) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    e.preventDefault();
    beginHandoff(slug);
    window.setTimeout(() => router.push(href), HANDOFF_NAV_MS);
  };
  /** Already there — the name stays plain rather than linking to this page. */
  const onArtistPage = usePathname() === artistHref;

  const line = scrubbing ? LINE_SCRUB : LINE_REST;
  const progress = duration ? Math.min(1, currentTime / duration) : 0;

  return (
    <div className="fixed bottom-[47px] left-1/2 z-40 -translate-x-1/2 p-4 text-ink">
      {/*
       * The pill keeps its own ink on every surface — in the Figma the icons stay
       * #222 on teal and on oxblood alike, because they sit on a light scrim
       * rather than on the flooded page.
       */}
      <div
        onPointerEnter={() => onEngagedChange(true)}
        onPointerLeave={() => onEngagedChange(false)}
        // Capture, so tabbing into any control below expands the pill first.
        onFocusCapture={() => onEngagedChange(true)}
        onBlurCapture={() => onEngagedChange(false)}
        style={{
          width,
          height,
          backgroundColor: "var(--dc-player-fill)",
          transition: `width 500ms ${EASE}, height 500ms ${EASE}, border-color 500ms ${EASE}`,
        }}
        className={cn(
          "dc-glass relative overflow-hidden rounded-pill border",
          "[--dc-ink:#222222] [--dc-ink-muted:#888888]",
          // The violet hairline belongs to the reduced form only.
          mini ? "border-[#795EFF]" : "border-transparent",
        )}
      >
        {/* ---- Mini (Variant3): the wave, driven by the audio ---- */}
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
          <SongsWaveIcon className="relative size-8 text-ink" playing={playing} />
        </span>

        {/* ---- Everything the open pill holds ---- */}
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-300",
            mini && "pointer-events-none opacity-0",
          )}
        >
          {/* The timeline column — first, so the controls painted after it keep
              the pointer at rest. See the note on the component. */}
          <Scrubber
            line={line}
            progress={progress}
            currentTime={currentTime}
            duration={duration}
            scrubbing={scrubbing}
            onSeek={seek}
            onArm={armScrub}
            onDisarm={disarmScrub}
            onKeyboardFocus={setOverProgress}
            onDragStart={() => setDragging(true)}
          />

          {/* Artwork — x=40, y=34, 32×32. Gone while scrubbing, per Variant5. */}
          <span
            style={{ left: 40, top: 34 }}
            className={cn(
              "absolute size-8 overflow-hidden rounded-lg bg-card transition-opacity duration-300",
              scrubbing && "opacity-0",
            )}
          >
            {artwork && (
              <Image src={artwork} alt="" fill sizes="32px" className="object-cover" />
            )}
          </span>

          {/*
           * The transport — x=96, 176 wide, 32 tall. The gaps are the frame's:
           * 24 out to the accents, 8 between the three transport controls, which
           * is what makes the middle cluster read as one unit.
           *
           * Deliberately NOT faded or blurred while scrubbing: the sheet below
           * is what softens it.
           */}
          <div
            style={{
              left: 96,
              top: scrubbing ? TRANSPORT_TOP_SCRUB : TRANSPORT_TOP,
              width: 176,
              filter: scrubbing ? `blur(${TRANSPORT_BLUR}px)` : "blur(0px)",
              transition: `top 400ms ${EASE}, filter 300ms ${EASE}`,
            }}
            className="absolute flex h-8 items-center"
          >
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

            <span className="ml-6 flex items-center gap-2">
              <IconButton onClick={previous} label="Morceau précédent" active>
                <BackwardIcon className="size-6" />
              </IconButton>
              <IconButton onClick={toggle} label={playing ? "Pause" : "Lecture"} active>
                {playing ? <PauseIcon className="size-8" /> : <PlayIcon className="size-8" />}
              </IconButton>
              <IconButton onClick={next} label="Morceau suivant" active>
                <ForwardIcon className="size-6" />
              </IconButton>
            </span>

            <span className="ml-6">
              <IconButton
                onClick={toggleShuffle}
                label={shuffled ? "Désactiver la lecture aléatoire" : "Lecture aléatoire"}
                active={shuffled}
              >
                <ShuffleIcon className="size-4" />
              </IconButton>
            </span>
          </div>


          {/*
           * Variant5's frosted sheet — white 5%, 24px background blur. It sits
           * OVER the transport rather than dimming it, so the controls stay at
           * full strength underneath and simply read as soft.
           *
           * It spans the whole pill, border included, where the frame draws it as
           * 368×80 at y=11. That inset is invisible *in Figma*, over a uniform
           * light pill; rendered on a flooded page with a real backdrop blur it
           * draws two hard horizontal seams and the sheet reads as a panel stuck
           * onto the player. A deviation from the frame's numbers in service of
           * its intent — this is the pill going frosted, not an inset panel.
           */}
          <div
            aria-hidden
            style={{
              backgroundColor: "rgb(255 255 255 / 0.05)",
              backdropFilter: "blur(24px)",
              WebkitBackdropFilter: "blur(24px)",
            }}
            className={cn(
              // `-inset-px` so it covers the pill's 1px border too: stopping at
              // the padding box leaves a rim of un-frosted pill around the edge.
              "pointer-events-none absolute -inset-px transition-opacity duration-300",
              scrubbing ? "opacity-100" : "opacity-0",
            )}
          />

          {/* ---- Timecodes, on top of the sheet ---- */}
          <div
            aria-hidden
            style={{ top: TIMES_TOP, left: TIMES_INSET, right: TIMES_INSET }}
            className={cn(
              // `text-black` is set here rather than inherited: the outer
              // container resolved --dc-ink against the page's ink, and
              // inheritance passes the resolved colour, not the variable.
              // Tabular figures are ours — the frame shows static times, and
              // proportional digits would make the counter jitter.
              "absolute flex justify-between text-[13px] font-light leading-[14px] text-black tabular-nums",
              // Never a pointer target, even when lit. The timecodes sit above
              // the bar, so approaching them used to take the pointer out of the
              // hover zone — the numbers vanished from under the cursor that was
              // reaching for them, and the state flickered.
              "pointer-events-none transition-opacity duration-200",
              scrubbing ? "opacity-100" : "opacity-0",
            )}
          >
            <span>{formatDuration(currentTime)}</span>
            <span>{formatDuration(duration)}</span>
          </div>

          {/* ---- Progress ---- */}

          {/*
           * Volume — x=296, y=34, 32×32, black rather than the transport's #222.
           * The icon is the frame's; the slider is ours, the frames only ever draw
           * the icon.
           *
           * It opens to the RIGHT, into the width the pill gains, and the icon
           * does not move. Both halves of that matter:
           *
           * - Opening leftward put the slider across the progress line, since the
           *   line ends 24px short of the icon and the slider needs 72. The two
           *   read as one broken bar.
           * - Moving the icon rightward to make room was worse: it slid out from
           *   under the pointer, so the hover dropped, so it slid back, so the
           *   pointer was on it again — a visible flutter.
           *
           * Invisible while scrubbing, per Variant5, but never inert: it has to
           * stay hit-testable or it could not catch the pointer that is coming to
           * bring it back.
           */}
          <span
            style={{ left: 296, top: 34 }}
            className={cn(
              "absolute flex h-8 items-center gap-2 transition-opacity duration-300",
              scrubbing && "opacity-0",
            )}
            onPointerEnter={() => setOverVolume(true)}
            onPointerLeave={() => setOverVolume(false)}
            onFocusCapture={() => setOverVolume(true)}
            onBlurCapture={() => setOverVolume(false)}
          >
            {/*
             * Same ink as the transport. The frame draws this glyph at #000000
             * against the transport's #222222 — a real 34-value gap that reads as
             * the volume being heavier than everything beside it. Copied
             * literally at first; the two now match.
             */}
            <IconButton
              onClick={toggleMuted}
              label={muted ? "Rétablir le son" : "Couper le son"}
              active
            >
              <VolumeIcon muted={muted} className="size-8" />
            </IconButton>
            <VolumeSlider open={volumeOpen} volume={muted ? 0 : volume} onChange={setVolume} />
          </span>

          {/*
           * The caption, inside the pill at y=68 — Archivo Light 12, black. The
           * artist's name is the only way into their page; see the note in the
           * commit that added it.
           */}
          <p
            style={{ top: CAPTION_TOP }}
            // The line of text is full-width but the name is not: the handlers
            // go on the link itself, so approaching the artist's name holds the
            // caption up while the empty space either side of it does not.
            className={cn(
              "absolute inset-x-0 text-center text-[12px] font-light leading-[13px] text-black",
              "pointer-events-none transition-opacity duration-300",
              scrubbing && "opacity-0",
            )}
          >
            {onArtistPage ? (
              <span aria-current="page">{track.artist.name}</span>
            ) : (
              <Link
                href={artistHref}
                onClick={(e) => handOff(e, track.artist.slug, artistHref)}
                // Faded rule rather than a hover-only one: the whole point is
                // that this path be findable.
                className="pointer-events-auto underline decoration-current/30 underline-offset-4 transition-[text-decoration-color] hover:decoration-current"
                aria-label={`Page de ${track.artist.name}`}
                // An invisible caption must not be a tab stop.
                tabIndex={mini || scrubbing ? -1 : 0}
              >
                {track.artist.name}
              </Link>
            )}
            {track.release?.title ? ` • ${track.release.title}` : ""}
            {` • ${track.title}`}
          </p>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-center text-sm font-light opacity-80">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * The progress line, in whichever of the two geometries is current: 176×2 at
 * x=96 at rest, 288×5 at x=40 while scrubbing, both with round caps.
 *
 * Track and fill are two stacked elements rather than one gradient, because the
 * frame's `Line 2` carries a round cap on both ends — a gradient stop would
 * leave the elapsed portion with a square edge where it meets the remainder.
 *
 * A range input rather than a styled div, because it brings keyboard seeking,
 * screen-reader semantics and drag handling with it. It is laid transparent over
 * the two bars, which are what you actually see.
 */
function Scrubber({
  line,
  progress,
  currentTime,
  duration,
  scrubbing,
  onSeek,
  onArm,
  onDisarm,
  onKeyboardFocus,
  onDragStart,
}: {
  line: { left: number; top: number; width: number; height: number };
  progress: number;
  currentTime: number;
  duration: number;
  scrubbing: boolean;
  onSeek: (seconds: number) => void;
  onArm: () => void;
  onDisarm: () => void;
  onKeyboardFocus: (focused: boolean) => void;
  onDragStart: () => void;
}) {
  // Before metadata loads, duration is 0 — a max of 0 would be a dead control,
  // so fall back and keep the fill at zero.
  const max = duration || 100;

  /**
   * The bars are positioned inside the column, whose own top moves between the
   * two states — so their offset is measured from it, not from the pill: pinned
   * to the line's pill coordinate while the column spans the pill, and simply
   * centred while the column is a band around the line.
   */
  const barTop = scrubbing ? line.top + 1 : GRAB_BAND / 2 - line.height / 2;

  return (
    /*
     * The timeline column. It has two heights, and which one is current is the
     * whole ergonomics of this control.
     *
     * At rest it is a band around the line and nothing more. It has to be: the
     * column is the width of the transport, so a full-height version at rest
     * would sit under play, the caption and the artist link, arming itself every
     * time the pointer went anywhere near them.
     *
     * Once the state is up it opens to the full height of the pill, border
     * included (`-inset-y-px`, not `inset-y-0` — the pill's 1px border would
     * otherwise leave it 99 tall in a 101 pill). By then the controls are cleared
     * away, so the pointer can wander vertically while working the bar without
     * the state falling out from under it.
     *
     * It is also the first of its siblings, so at rest the controls painted after
     * it take the pointer; raised above them (`z-10`) only once they are gone.
     */
    <div
      onPointerEnter={(e) => e.pointerType === "mouse" && onArm()}
      onPointerLeave={onDisarm}
      style={{
        left: line.left,
        width: line.width,
        top: scrubbing ? -1 : line.top - GRAB_BAND / 2 + line.height / 2,
        height: scrubbing ? "calc(100% + 2px)" : GRAB_BAND,
        transition: `left 400ms ${EASE}, width 400ms ${EASE}, top 400ms ${EASE}, height 400ms ${EASE}`,
      }}
      className={cn("absolute", scrubbing && "z-10")}
    >
      <Bar
        top={barTop}
        height={line.height}
        filled={`${progress * 100}%`}
        transition={`height 400ms ${EASE}, top 400ms ${EASE}`}
      />
      <input
        type="range"
        min={0}
        max={max}
        step={0.1}
        value={Math.min(currentTime, max)}
        onChange={(e) => onSeek(Number(e.target.value))}
        onPointerDown={onDragStart}
        // Tabbing to the bar raises Variant5 too — a keyboard user seeking
        // needs the timecodes as much as a pointer user does.
        onFocus={() => onKeyboardFocus(true)}
        onBlur={() => onKeyboardFocus(false)}
        aria-label="Position dans le morceau"
        // The control is the full column, not a band around the line: once the
        // timeline has taken over, anywhere in that height seeks. At rest it is
        // behind the controls, so it only catches what they do not.
        className={cn(
          "absolute inset-0 w-full cursor-pointer appearance-none bg-transparent",
          "[&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none",
          "[&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:border-0",
        )}
      />
    </div>
  );
}

/**
 * A bar, in the two-element form the frame's `Line 1` / `Line 2` require.
 *
 * Not one element with a gradient: both lines carry a ROUND cap, so the filled
 * part needs its own rounded ends. A gradient stop would leave a square edge
 * where the two colours meet.
 *
 * Shared by the timeline and the volume so the two cannot drift apart — the
 * volume was a gradient with a visible thumb until they were factored together.
 */
function Bar({
  top,
  height,
  filled,
  transition,
}: {
  top: number;
  height: number;
  /** CSS width of the filled part — a percentage of the bar's own box. */
  filled: string;
  transition?: string;
}) {
  return (
    <>
      <span
        style={{ top, height, backgroundColor: BAR_TRACK, transition }}
        className="pointer-events-none absolute inset-x-0 rounded-full"
      />
      <span
        style={{ top, height, width: filled, backgroundColor: BAR_FILL, transition }}
        className="pointer-events-none absolute left-0 rounded-full"
      />
    </>
  );
}

/**
 * The volume track, which unfolds rightward from the speaker icon on hover.
 *
 * Width animates from zero rather than the element mounting, so the opening is a
 * single continuous movement in step with the pill widening around it. The track
 * inside keeps its full 72 throughout, so the gesture reads as the bar being
 * uncovered rather than stretched.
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
      style={{ width: open ? VOLUME_TRACK_W : 0, transition: `width 500ms ${EASE}` }}
      className="block overflow-hidden"
    >
      {/* Fixed width inside the clip, so the track is revealed, not stretched. */}
      <span
        style={{ width: VOLUME_TRACK_W, height: GRAB_BAND }}
        className="relative block"
      >
        {/*
         * The timeline's ACTIVE thickness, not its resting one. The volume track
         * only ever exists while it is being used — it is unfolded by the pointer
         * and folds away again — so the 2px resting line is the wrong reference:
         * it is the line you have not reached for yet.
         */}
        <Bar
          top={GRAB_BAND / 2 - LINE_SCRUB.height / 2}
          height={LINE_SCRUB.height}
          filled={`${percent}%`}
        />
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
          // Transparent and thumbless over the bar, exactly like the timeline —
          // the two spans above are what you see.
          className={cn(
            "absolute inset-0 w-full cursor-pointer appearance-none bg-transparent",
            "[&::-webkit-slider-thumb]:size-0 [&::-webkit-slider-thumb]:appearance-none",
            "[&::-moz-range-thumb]:size-0 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:border-0",
          )}
        />
      </span>
    </span>
  );
}

/**
 * `active` selects between the design's two ink weights: primary transport is
 * full-strength #222, the repeat and shuffle accents are #888 until switched on.
 */
function IconButton({
  onClick,
  label,
  active,
  className,
  children,
}: {
  onClick: () => void;
  label: string;
  active?: boolean;
  className?: string;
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
        className,
      )}
    >
      {children}
    </button>
  );
}
