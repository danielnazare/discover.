"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayer } from "@/lib/player/store";
import { PauseIcon, PlayIcon } from "@/components/icons";
import {
  centreOffsetFor,
  centreOffsetOf,
  centringPath,
  COPIES,
  GAP,
  middleCopyOffset,
  period,
  ringDistance,
  sizeFor,
} from "@/components/gallery/layout";
import { EASE_CSS, SPRING_FALL, SPRING_SOFT } from "@/lib/easing";
import {
  fadeDelayFor,
  HANDOFF_FADE_MS,
  HANDOFF_H,
  HANDOFF_SHRINK_DELAY_MS,
  HANDOFF_SHRINK_MS,
  useHandoff,
} from "@/lib/handoff";
import { useIntro } from "@/lib/intro";
import { DeclareListeningView } from "@/lib/player/viewMode";
import { cn } from "@/lib/utils";
import type { TrackWithContext } from "@/lib/types";

/**
 * The gallery from `website.home` / `website.playing`.
 *
 * Four things make this screen work:
 *
 * 1. **Luminosity blend.** Cards render in `mix-blend-luminosity` over the page
 *    surface, so they are grayscale on the neutral background and become a
 *    duotone of whatever colour the playing artist floods in. The playing card
 *    drops the blend and is the only thing on screen in true colour — and at
 *    rest, hovering a card does the same, previewing what playing it would do.
 *
 * 2. **The arch.** Cards swell toward the one playing: 520px tall at the centre,
 *    then 440, 400, 360 as you step away, at a constant 1:2 ratio.
 *
 * 3. **The play cursor.** The translucent circle in the frame is the *mouse
 *    cursor* over a card, not a button drawn on it — so the pointer is hidden
 *    and this element follows it.
 *
 * 4. **An endless row.** The roster is rendered several times over and the scroll
 *    position is teleported by exactly one copy whenever it drifts out of the
 *    middle band. Because every copy is identical, the jump is invisible: there
 *    is no first artist and no last one.
 *
 * The vertical wheel drives it sideways, and playing a card centres it.
 */

/**
 * How long the arch takes to resize. The row's scroll animation reuses it, so the
 * layout shift and the scroll finish together — see the centring effect.
 */
const ARCH_MS = 700;

/**
 * How long the centring keeps correcting. Longer than the arch so the last pixels
 * of the width transition are absorbed rather than left as an offset.
 */
const SETTLE_MS = 950;

/** How long the opening spin runs, and the least distance it travels. */
const SPIN_MS = 2600;
const SPIN_MIN_PX = 4200;

/**
 * The copy of the playing card nearest the viewport centre.
 *
 * The row renders the roster several times over, so `aria-pressed="true"` matches
 * one button per copy. Centring has to follow the one the visitor is looking at,
 * not whichever happens to come first in the DOM.
 */
function nearestActiveCard(scroller: HTMLElement): HTMLElement | null {
  const cards = [...scroller.querySelectorAll<HTMLElement>('button[aria-pressed="true"]')];
  if (cards.length === 0) return null;

  const centre = scroller.getBoundingClientRect().x + scroller.clientWidth / 2;
  return cards.reduce((best, card) => {
    const rect = card.getBoundingClientRect();
    const bestRect = best.getBoundingClientRect();
    return Math.abs(rect.x + rect.width / 2 - centre) <
      Math.abs(bestRect.x + bestRect.width / 2 - centre)
      ? card
      : best;
  });
}

export function ArtistGallery({ tracks }: { tracks: TrackWithContext[] }) {
  // Select the id, not the track object: a primitive keeps the subscription from
  // re-rendering the whole row on unrelated store updates.
  const currentId = usePlayer((s) => s.queue[s.index]?.id ?? null);
  const playing = usePlayer((s) => s.playing);
  const play = usePlayer((s) => s.play);
  const toggle = usePlayer((s) => s.toggle);
  /** Set while the player's artist link is collapsing this card into a banner. */
  const handingOff = useHandoff((s) => s.slug);

  const scrollerRef = useRef<HTMLDivElement>(null);
  /** Set while a programmatic scroll is in flight, so wrapping does not fight it. */
  const suspendWrapRef = useRef(false);

  const count = tracks.length;
  const activeIndex = currentId ? tracks.findIndex((t) => t.id === currentId) : -1;
  const periodPx = count > 0 ? period(count, activeIndex) : 0;

  /**
   * Looping only makes sense once one copy is wider than the viewport. Below that
   * the duplicates would be visible side by side, which reads as a rendering bug
   * rather than as an endless row.
   */
  const [looping, setLooping] = useState(true);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || periodPx <= 0) return;

    const check = () => setLooping(periodPx > el.clientWidth * 1.2);
    check();

    const observer = new ResizeObserver(check);
    observer.observe(el);
    return () => observer.disconnect();
  }, [periodPx]);

  // Start in the middle copy so there is content to scroll into either way.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !looping || periodPx <= 0) return;
    if (el.scrollLeft === 0) el.scrollLeft = periodPx;
  }, [looping, periodPx]);

  // ---- The wrap that makes the row endless -------------------------------
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !looping || periodPx <= 0) return;

    function onScroll() {
      if (suspendWrapRef.current) return;

      // Keep the viewport inside the middle copy. Shifting by exactly one period
      // lands on the identical card in the neighbouring copy, so nothing moves
      // on screen.
      if (el!.scrollLeft < periodPx * 0.5) el!.scrollLeft += periodPx;
      else if (el!.scrollLeft > periodPx * 1.5) el!.scrollLeft -= periodPx;
    }

    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [looping, periodPx]);

  // ---- Vertical wheel drives the horizontal row ---------------------------
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;

    function onWheel(e: WheelEvent) {
      // Trackpads already send horizontal deltas; hijacking those would fight
      // the user's own sideways gesture.
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (el!.scrollWidth <= el!.clientWidth) return;

      // Firefox reports lines, and page-scroll devices report pages.
      const step =
        e.deltaMode === 1
          ? e.deltaY * 16
          : e.deltaMode === 2
            ? e.deltaY * el!.clientWidth
            : e.deltaY;

      e.preventDefault();
      el!.scrollLeft += step;
    }

    // Not React's `onWheel`: that listener is passive, so `preventDefault` there
    // is ignored and the page scrolls as well as the row.
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // ---- Centre the playing card ------------------------------------------
  useEffect(() => {
    if (activeIndex === -1 || count === 0) return;

    const el = scrollerRef.current;
    if (!el) return;

    const base = centreOffsetFor(count, activeIndex, 0) - el.clientWidth / 2;

    // Aim at whichever copy of the card is nearest, so the row never travels the
    // long way round to reach a card that is already just off-screen.
    const target = looping
      ? base + Math.round((el.scrollLeft - base) / periodPx) * periodPx
      : base;

    const settle = () => {
      suspendWrapRef.current = false;
      if (looping) el.scrollLeft = middleCopyOffset(el.scrollLeft, periodPx);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollLeft = Math.max(0, target);
      settle();
      return;
    }

    /*
     * The card's on-screen position is animated directly, rather than animating
     * `scrollLeft` and hoping the layout cooperates.
     *
     * Starting playback resizes the cards, so the row's layout keeps shifting for
     * as long as that CSS transition runs. Animating the scroll on its own clock —
     * whether via `scrollTo({ behavior: "smooth" })` or by hand — desynchronises
     * from that shift: committing 100-odd new card widths costs a long frame, so
     * the two animations start at measurably different moments even when they
     * share a curve and a duration. The row then lurches forward and drifts back,
     * which is exactly the wobble this replaces.
     *
     * So each frame reads where the card actually is and nudges `scrollLeft` by
     * the difference. Closed loop: whatever the transition does to the layout, the
     * card still travels smoothly to the centre and lands exactly on it.
     */
    const card = nearestActiveCard(el);
    if (!card) {
      el.scrollLeft = Math.max(0, target);
      settle();
      return;
    }

    const centreOf = (node: HTMLElement) => {
      const rect = node.getBoundingClientRect();
      return rect.x + rect.width / 2 - el.getBoundingClientRect().x;
    };

    const viewportCentre = el.clientWidth / 2;
    const startCentre = centreOf(card);
    const start = performance.now();
    let frame = 0;
    let finished = false;

    const finish = () => {
      if (finished) return;
      finished = true;
      settle();
    };

    function tick(now: number) {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / ARCH_MS);
      const want = centringPath(startCentre, viewportCentre, t);

      const drift = centreOf(card!) - want;
      if (Math.abs(drift) > 0.5) el!.scrollLeft += drift;

      // Keep correcting past the nominal duration: the width transition may still
      // be settling, and stopping early would leave the card a few pixels off.
      if (elapsed < SETTLE_MS) frame = requestAnimationFrame(tick);
      else finish();
    }

    suspendWrapRef.current = true;
    frame = requestAnimationFrame(tick);

    /*
     * Backstop. `requestAnimationFrame` does not fire in a background tab, so
     * without this the card would simply never be centred for anyone who starts
     * a track and switches away. Timers keep running, so this lands it.
     */
    const backstop = setTimeout(() => {
      if (finished) return;
      cancelAnimationFrame(frame);
      el.scrollLeft = Math.max(0, target);
      finish();
    }, SETTLE_MS + 250);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(backstop);
      suspendWrapRef.current = false;
    };
  }, [activeIndex, count, looping, periodPx]);

  // ---- The opening spin ---------------------------------------------------
  const introReady = useIntro((s) => s.ready);
  const spunRef = useRef(false);

  useEffect(() => {
    if (!introReady || spunRef.current || count === 0) return;

    const el = scrollerRef.current;
    if (!el || !looping || periodPx <= 0) return;

    // Only on arrival. Coming back with music playing belongs to the centring
    // effect above, which puts the *playing* card in the middle.
    if (activeIndex !== -1) return;

    spunRef.current = true;

    /*
     * Which artist the row settles on is left to chance, deliberately: the site
     * exists so that nobody chooses for you, and a fixed landing would make the
     * same artist the front page for everyone.
     */
    const landing = Math.floor(Math.random() * count);
    const base = centreOffsetOf(count, -1, landing, 0) - el.clientWidth / 2;

    // Land in whichever copy is at least SPIN_MIN_PX to the right, so the spin
    // always travels a real distance before stopping.
    const from = el.scrollLeft;
    const copies = Math.ceil((from + SPIN_MIN_PX - base) / periodPx);
    const to = base + copies * periodPx;

    const settle = () => {
      suspendWrapRef.current = false;
      el!.scrollLeft = middleCopyOffset(el!.scrollLeft, periodPx);
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.scrollLeft = to;
      settle();
      return;
    }

    suspendWrapRef.current = true;
    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const t = Math.min(1, (now - start) / SPIN_MS);
      // Quintic ease-out: leaves fast, then a long deceleration that reads as a
      // wheel losing momentum rather than a slide coming to a stop. Deliberately
      // not the arch's curve — a roulette should overshoot the eye, not settle
      // like a resize.
      const eased = 1 - (1 - t) ** 5;
      el!.scrollLeft = from + (to - from) * eased;

      if (t < 1) frame = requestAnimationFrame(tick);
      else settle();
    }

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      suspendWrapRef.current = false;
    };
  }, [introReady, looping, periodPx, count, activeIndex]);

  // ---- Play cursor -------------------------------------------------------
  const cursorRef = useRef<HTMLDivElement>(null);
  const [cursorMode, setCursorMode] = useState<"hidden" | "play" | "pause">("hidden");
  const [pressed, setPressed] = useState(false);

  // Written straight to the DOM rather than through state: this fires on every
  // pointer move and a re-render per frame would stutter the arch transition.
  const moveCursor = useCallback((x: number, y: number) => {
    const el = cursorRef.current;
    if (el) el.style.transform = `translate3d(${x - 32}px, ${y - 32}px, 0)`;
  }, []);

  const copies = looping ? COPIES : 1;

  return (
    <section
      aria-label="Artistes à découvrir"
      ref={scrollerRef}
      /*
       * The surface colour is repeated here on purpose. `mix-blend-luminosity`
       * blends against the nearest stacking context, so the cards need a backdrop
       * inside this subtree — relying on `body` alone breaks the effect the moment
       * any ancestor gains a transform or opacity.
       */
      className="flex min-h-dvh items-center overflow-x-auto overflow-y-hidden bg-surface [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") moveCursor(e.clientX, e.clientY);
      }}
      onPointerLeave={() => {
        setCursorMode("hidden");
        setPressed(false);
      }}
      onPointerDown={(e) => e.pointerType === "mouse" && setPressed(true)}
      onPointerUp={() => setPressed(false)}
    >
      {/* This is the listening view: the player keeps its full transport here
          rather than minimising. */}
      <DeclareListeningView />

      {/* No edge padding: a pad on one end would break the periodicity the wrap
          depends on. The uniform gap is the only spacing. */}
      <div className="flex w-max items-center" style={{ gap: GAP }}>
        {Array.from({ length: copies }, (_, copy) =>
          tracks.map((track, i) => {
            const isActive = track.id === currentId;
            // Only the middle copy is real as far as assistive tech and the tab
            // order are concerned; the rest are visual duplicates.
            const isClone = looping && copy !== 1;

            return (
              <ArtistCard
                key={`${copy}-${track.id}`}
                track={track}
                distance={
                  activeIndex === -1 ? null : ringDistance(i, activeIndex, count)
                }
                isActive={isActive}
                isClone={isClone}
                handoff={handingOff !== null}
                isHandoffTarget={track.artist.slug === handingOff}
                onActivate={() => (isActive ? toggle() : play(track, tracks))}
                onHoverStart={(e) => {
                  if (e.pointerType !== "mouse") return;
                  moveCursor(e.clientX, e.clientY);
                  setCursorMode(isActive && playing ? "pause" : "play");
                }}
                onHoverEnd={() => setCursorMode("hidden")}
              />
            );
          }),
        )}
      </div>

      {/*
       * The cursor itself. `pointer-events-none` so it never blocks the card
       * underneath, and hidden on coarse pointers where there is no cursor to
       * replace — touch users tap the card directly.
       */}
      <div
        ref={cursorRef}
        aria-hidden
        className={cn(
          "pointer-events-none fixed left-0 top-0 z-50 hidden size-16 place-items-center rounded-pill",
          // White at 40% is the measured fill from the Figma render.
          "dc-glass bg-white/40 transition-[opacity,scale] duration-200",
          "[@media(pointer:fine)]:grid",
          cursorMode === "hidden" ? "opacity-0" : "opacity-100",
          // Presses read on the cursor as well as the card, so the click lands
          // visually even though the pointer itself is hidden.
          pressed ? "scale-90" : "scale-100",
        )}
      >
        {cursorMode === "pause" ? (
          <PauseIcon className="size-8 text-white" />
        ) : (
          <PlayIcon className="size-8 text-white" />
        )}
      </div>
    </section>
  );
}

function ArtistCard({
  track,
  distance,
  isActive,
  isClone,
  handoff,
  isHandoffTarget,
  onActivate,
  onHoverStart,
  onHoverEnd,
}: {
  track: TrackWithContext;
  distance: number | null;
  isActive: boolean;
  isClone: boolean;
  /** A handover is running — every card that is not its target steps aside. */
  handoff: boolean;
  isHandoffTarget: boolean;
  onActivate: () => void;
  onHoverStart: (e: React.PointerEvent) => void;
  onHoverEnd: () => void;
}) {
  const { w, h } = sizeFor(distance);

  return (
    <button
      type="button"
      onClick={onActivate}
      onPointerEnter={onHoverStart}
      onPointerLeave={onHoverEnd}
      aria-label={`${track.artist.name} — ${track.title}`}
      aria-pressed={isActive}
      // Clones stay clickable — they are what the user sees — but they are absent
      // from the tab order and the accessibility tree, so the roster is announced
      // once rather than three times.
      aria-hidden={isClone || undefined}
      tabIndex={isClone ? -1 : undefined}
      style={{
        /*
         * Handing over to the artist page: every other card steps aside, farthest
         * first, then this one keeps its width and falls to the banner's height.
         * The remaining beats happen on the next page, where the banner opens from
         * exactly this box and the content follows it in.
         *
         * Their own clocks, faster than the arch's 700ms, which would still be
         * settling when the navigation lands.
         */
        width: w,
        height: handoff && isHandoffTarget ? HANDOFF_H : h,
        /*
         * Leaving cards do not just stop being visible — they drop away and
         * shrink out. A card that only fades reads as a rendering glitch; one
         * that moves reads as making room.
         */
        opacity: handoff && !isHandoffTarget ? 0 : 1,
        translate: handoff && !isHandoffTarget ? "0 24px" : undefined,
        scale: handoff && !isHandoffTarget ? "0.92" : undefined,
        /*
         * Written out rather than composed from utilities because the two
         * transitions run at different speeds on purpose: the arch is a slow
         * settling movement, the hover response has to feel immediate.
         */
        transition: !handoff
          ? `width ${ARCH_MS}ms ${EASE_CSS}, height ${ARCH_MS}ms ${EASE_CSS}, scale 220ms ${EASE_CSS}`
          : isHandoffTarget
            ? `height ${HANDOFF_SHRINK_MS}ms ${HANDOFF_SHRINK_DELAY_MS}ms ${SPRING_FALL.css}`
            : [
                `opacity ${HANDOFF_FADE_MS}ms ${fadeDelayFor(distance)}ms ${SPRING_SOFT.css}`,
                `translate ${HANDOFF_FADE_MS}ms ${fadeDelayFor(distance)}ms ${SPRING_SOFT.css}`,
                `scale ${HANDOFF_FADE_MS}ms ${fadeDelayFor(distance)}ms ${SPRING_SOFT.css}`,
              ].join(", "),
      }}
      className={cn(
        "group relative shrink-0 overflow-hidden rounded-pill bg-card",
        /*
         * Hover lifts the card, and a press gives way *relative to that lift* —
         * hence 1.04 rather than a value below 1, which would snap too far back
         * from 1.10. On touch, where there is no hover, the press simply reads as
         * a small growth.
         *
         * Both use `scale` rather than width/height on purpose: a transform does
         * not affect layout, so neighbours stay put and — more importantly — the
         * width of a copy is unchanged, which is the invariant the endless loop
         * depends on. At 1.10 a resting card grows 9px each side into a 16px gap,
         * so it lifts clear without ever touching its neighbour.
         */
        "hover:scale-[1.10] active:scale-[1.04]",
        // The pointer is replaced by the play cursor over a card.
        "[@media(pointer:fine)]:cursor-none",
        // The playing card is the only element resting in true colour.
        !isActive && "mix-blend-luminosity",
        /*
         * Hovering any other card brings its photo back into colour — a preview
         * of what playing it would do to the whole page.
         *
         * This used to be limited to the resting gallery, on the reasoning that
         * once something is playing the colour belongs to that card and nothing
         * should compete with it. It reads better the other way: the preview is
         * exactly as useful while listening, and withholding it made the row feel
         * frozen once playback started.
         *
         * The switch is instant because `mix-blend-mode` is not an animatable
         * property. Fading it would mean stacking a second copy of every image,
         * and the blend has to stay on the card itself to tint against the page
         * surface rather than against the card's own backdrop.
         */
        "hover:mix-blend-normal",
      )}
    >
      {track.artist.imageUrl ? (
        <Image
          src={track.artist.imageUrl}
          alt={isClone ? "" : track.artist.name}
          fill
          sizes="260px"
          className="object-cover"
          // Only the arch's neighbourhood matters immediately; the rest of a
          // roster this long loads as the row is scrolled.
          loading={distance !== null && distance <= 1 ? "eager" : "lazy"}
        />
      ) : null}
    </button>
  );
}
