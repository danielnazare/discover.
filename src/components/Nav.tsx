"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { MenuIcon } from "@/components/icons";
import { useActiveSurface } from "@/lib/surface";
import { NEUTRAL_LABEL } from "@/lib/categories";
import { useMenu } from "@/lib/menu";

/**
 * Top navigation. Figma: `nav` — 32px from the top, 64px side padding, logo left,
 * centred label, actions right.
 *
 * The centre label is the one moving part: it reads "discover." at rest and
 * swaps to the active category's name once something plays, so the wordmark
 * doubles as a status line.
 */
export function Nav() {
  const { label } = useActiveSurface();
  const menuOpen = useMenu((s) => s.open);
  const toggleMenu = useMenu((s) => s.toggle);
  const closeMenu = useMenu((s) => s.close);
  const atRest = label === NEUTRAL_LABEL;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-8 z-40">
      <nav className="relative mx-auto flex w-full max-w-[1440px] items-center justify-between px-16 py-4 text-ink">
        <Link href="/" aria-label="discover. — accueil" className="pointer-events-auto">
          <Logo className="h-10 w-[40.96px]" />
        </Link>

        {/*
         * Absolutely centred on the viewport rather than laid out between the
         * two clusters, so the label does not shift when "[join now]" changes
         * width in another locale.
         */}
        <p
          aria-live="polite"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[32px] font-semibold"
        >
          {atRest ? (
            <>
              discover<span aria-hidden>.</span>
            </>
          ) : (
            label
          )}
        </p>

        {/*
         * Open, the whole right-hand cluster becomes a single `[close]`, per the
         * mockup — the hamburger does not stay alongside it.
         */}
        <div className="pointer-events-auto flex items-center gap-10 text-[18px] font-semibold">
          {menuOpen ? (
            <button type="button" onClick={closeMenu}>
              [close]
            </button>
          ) : (
            <>
              <Link href="/rejoindre">[join now]</Link>
              <button
                type="button"
                onClick={toggleMenu}
                aria-label="Ouvrir le menu"
                aria-expanded={false}
                className="grid place-items-center"
              >
                <MenuIcon className="size-6" />
              </button>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
