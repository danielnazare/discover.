"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useIntro } from "@/lib/intro";
import { cn } from "@/lib/utils";

/**
 * The `preloader` frame: "discover." holds still while a column of words rolls
 * through the slot beside it.
 *
 * The Figma shows one frozen moment — "music" centred at full strength, its
 * neighbours at 30% and 16% opacity. That falloff is the whole animation spec:
 * the column scrolls one word at a time and each word brightens as it reaches
 * the middle. Geometry is literal: 44px lines on a 60px pitch, 40px Archivo
 * SemiBold, so the centred word sits on "discover."'s baseline.
 *
 * That frozen moment is also where the roll *stops* — see `FINAL_INDEX`.
 */

/** In the designer's order. */
const WORDS = ["style", "artists", "music", "song", "melody"] as const;

/**
 * The word the roll settles on — and it is not the last one.
 *
 * The frame's single frozen moment has "music" centred with two words above it
 * and two below, at 30% and 16%. Rolling to the end of the list instead landed on
 * "melody", which leaves the two rows beneath it empty: the falloff the frame is
 * built around only exists on one side. Stopping here is what reproduces the
 * composition, and "song" and "melody" still do their work as the lower
 * neighbours.
 */
const FINAL_INDEX = WORDS.indexOf("music");

const ROW_HEIGHT = 44;
const ROW_PITCH = 60;
/** Visible rows, so two neighbours show on each side of the lit word. */
const WINDOW_ROWS = 5;
const CENTRE_ROW = 2;
/** The wordmark's column offset in the frame's grid. */
const WORD_COLUMN_X = 163;
const MS_PER_WORD = 420;
const MS_FADE_OUT = 700;

const SESSION_KEY = "dc:preloaded";

/** Opacity by distance from the centre slot, transcribed from the frame. */
function opacityAt(distance: number) {
  if (distance === 0) return 1;
  if (distance === 1) return 0.3;
  if (distance === 2) return 0.16;
  return 0;
}

/**
 * Whether this visit gets a preloader.
 *
 * Cached in a module variable because `getSnapshot` must return a stable value,
 * and because the answer genuinely cannot change within a page load: it is
 * "first view in this tab, and motion is welcome".
 */
let decision: boolean | null = null;

function shouldRunSnapshot(): boolean {
  if (decision !== null) return decision;
  decision =
    !sessionStorage.getItem(SESSION_KEY) &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return decision;
}

// The value is read once and never pushed to; there is nothing to subscribe to.
const noSubscribe = () => () => {};

export function Preloader() {
  /*
   * Read through `useSyncExternalStore` rather than in an effect: it is a
   * client-only value that must be `false` during server render and hydration,
   * and this is the supported way to say so without a cascading re-render or a
   * hydration mismatch.
   */
  const shouldRun = useSyncExternalStore(noSubscribe, shouldRunSnapshot, () => false);

  const [phase, setPhase] = useState<"running" | "leaving" | "done">("running");
  const [index, setIndex] = useState(0);

  const markReady = useIntro((s) => s.markReady);

  // Mark the tab as seen. A write, no state — safe in an effect body.
  useEffect(() => {
    if (!shouldRun) return;
    try {
      sessionStorage.setItem(SESSION_KEY, "1");
    } catch {
      // Private browsing: the preloader simply replays next navigation.
    }
  }, [shouldRun]);

  /*
   * Hand over as the overlay starts to fade, so the gallery's opening spin runs
   * into view rather than finishing behind it. With no preloader to wait for, hand
   * over at once.
   *
   * `shouldRunSnapshot()` is read directly rather than through the `shouldRun`
   * binding above: that one is `false` for the hydration render by design, and
   * trusting it here handed over immediately — the spin then played out unseen,
   * behind the overlay. Effects only run on the client, so the real value is
   * available.
   */
  useEffect(() => {
    if (!shouldRunSnapshot() || phase === "leaving" || phase === "done") markReady();
  }, [phase, markReady]);

  // Roll the column, then hand over to the fade. Every state change below
  // happens inside a timer, never synchronously during the effect.
  useEffect(() => {
    if (!shouldRun || phase !== "running") return;

    const atEnd = index >= FINAL_INDEX;
    const t = setTimeout(
      () => (atEnd ? setPhase("leaving") : setIndex((i) => i + 1)),
      MS_PER_WORD,
    );
    return () => clearTimeout(t);
  }, [shouldRun, phase, index]);

  useEffect(() => {
    if (phase !== "leaving") return;
    const t = setTimeout(() => setPhase("done"), MS_FADE_OUT);
    return () => clearTimeout(t);
  }, [phase]);

  if (!shouldRun || phase === "done") return null;

  return (
    <div
      // Decoration over content that is already in the DOM; announcing it would
      // just interrupt a screen reader mid-page.
      aria-hidden
      className={cn(
        "fixed inset-0 z-[100] grid place-items-center bg-surface",
        "transition-opacity duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
        phase === "leaving" ? "pointer-events-none opacity-0" : "opacity-100",
      )}
    >
      {/*
       * Five rows tall, matching the frame: the neighbours stay visible and
       * faded rather than being clipped away, which is what makes it read as a
       * wheel instead of a swap.
       */}
      <div
        className="relative w-[296.197px] overflow-hidden text-[40px] font-semibold leading-[1.1]"
        style={{ height: ROW_PITCH * WINDOW_ROWS - (ROW_PITCH - ROW_HEIGHT) }}
      >
        {/* Anchored to the centre row so the wordmark sits on the lit word's baseline. */}
        <span
          className="absolute left-0 whitespace-nowrap"
          style={{ top: CENTRE_ROW * ROW_PITCH }}
        >
          discover.
        </span>

        <span
          className="absolute block transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            left: WORD_COLUMN_X,
            transform: `translateY(${(CENTRE_ROW - index) * ROW_PITCH}px)`,
          }}
        >
          {WORDS.map((word, i) => (
            <span
              key={word}
              className="block transition-opacity duration-[420ms]"
              style={{
                height: ROW_HEIGHT,
                marginBottom: ROW_PITCH - ROW_HEIGHT,
                opacity: opacityAt(Math.abs(i - index)),
              }}
            >
              {word}
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
