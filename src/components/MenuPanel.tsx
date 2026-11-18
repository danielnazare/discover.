"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useMenu } from "@/lib/menu";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/lib/auth/actions";

/**
 * The menu panel.
 *
 * Geometry measured off Daniel's mockup rather than estimated: the shape is a
 * 424×530 slab pinned to the top-right corner whose bottom is a **perfect
 * semicircle** — the arc's centre sits at (1228, 318) with radius 212, which is
 * exactly half the panel's width. Sampled points along the curve agree with that
 * circle to the pixel, so it is one radius, not a guessed blob.
 *
 * Over the flat page the panel is nearly invisible (it measured #E8E8E8 against a
 * #E8E8E8 background, with only a 1px rim marking the edge) — which is what a
 * blur over a flat colour does. It only reveals itself where it crosses the
 * artist cards. That is the whole charm of it, and the reason it uses the same
 * `.dc-glass` material as the player and the cursor.
 */

const PANEL_W = 424;
const PANEL_H = 530;

/** Item pitch and the first item's position, both measured from the mockup. */
const FIRST_ITEM_TOP = 132;
const ITEM_PITCH = 43;
/** "Sign out" sits a further ~63px down, detached from the group above it. */
const SIGN_OUT_TOP = 366;

type Item = {
  label: string;
  /** Absent while inert — either the feature doesn't exist yet, or (for
   *  "Account") the visitor isn't signed in. See the note below. */
  href?: string;
};

/*
 * "Discoveries" always has a destination: the gallery, shown as the active
 * item while on that screen. "Profile" and "Settings" stay inert — those
 * account features are still out of scope. "Account" gets a real
 * destination once signed in; signed out, it's inert like the others,
 * exactly as before auth existed.
 */
function itemsFor(isAuthenticated: boolean): Item[] {
  return [
    { label: "Profile" },
    { label: "Discoveries", href: "/" },
    { label: "Account", href: isAuthenticated ? "/compte" : undefined },
    { label: "Settings" },
  ];
}

export function MenuPanel({ isAuthenticated }: { isAuthenticated: boolean }) {
  const open = useMenu((s) => s.open);
  const close = useMenu((s) => s.close);
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape closes, as any overlay should.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Move focus to the panel so keyboard users are not left behind the trigger.
  // The container, not the first item: focusing an item would draw a focus ring
  // on a pointer-driven open, which the design does not have.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
  }, [open]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Menu"
      aria-hidden={!open}
      // Focusable so opening can move focus to the panel itself rather than to
      // the first item, which would paint a focus ring the design does not have.
      tabIndex={-1}
      data-focus-silent
      style={{
        width: PANEL_W,
        height: PANEL_H,
        /*
         * The fill is the page's own surface colour at 85% — solved from the
         * mockup, where the panel measured identical to the background over flat
         * areas yet still let a faint ghost of the cards through (alphas of
         * 0.85 / 0.88 / 0.90 / 0.79 / 0.86 across five samples). Taking the flood
         * colour also means the panel follows the artist being played, like
         * everything else on the page.
         */
        backgroundColor:
          "color-mix(in srgb, var(--dc-surface) 85%, transparent)",
      }}
      className={cn(
        "dc-glass fixed right-0 top-0 z-30 rounded-b-[212px] outline-none",
        "transition-[opacity,scale] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        // Grows out of the top-right corner it is pinned to.
        "origin-top-right",
        open
          ? "scale-100 opacity-100"
          : "pointer-events-none scale-95 opacity-0",
      )}
    >
      {/*
       * Items are centred on the panel's own centre line, which is also the
       * semicircle's centre — measured at x=1228 for all four, to within a pixel.
       */}
      <ul className="relative h-full text-center text-2xl">
        {itemsFor(isAuthenticated).map((item, i) => (
          <li
            key={item.label}
            className="absolute inset-x-0"
            style={{ top: FIRST_ITEM_TOP + i * ITEM_PITCH }}
          >
            <MenuEntry
              item={item}
              pathname={pathname}
              onNavigate={close}
              open={open}
            />
          </li>
        ))}

        <li className="absolute inset-x-0" style={{ top: SIGN_OUT_TOP }}>
          {isAuthenticated ? (
            <form action={signOutAction}>
              <button type="submit" tabIndex={open ? 0 : -1} className="text-[#777777] transition-colors hover:text-[#111111]">
                Sign out
              </button>
            </form>
          ) : (
            <MenuEntry
              item={{ label: "Sign out" }}
              pathname={pathname}
              onNavigate={close}
              open={open}
            />
          )}
        </li>
      </ul>
    </div>
  );
}

function MenuEntry({
  item,
  pathname,
  onNavigate,
  open,
}: {
  item: Item;
  pathname: string;
  onNavigate: () => void;
  open: boolean;
}) {
  const active = item.href !== undefined && pathname === item.href;

  /*
   * The mockup greys every item except the current page. Ink values are the
   * measured ones: near-black for the active entry, #777 for the rest.
   */
  const className = cn(
    "inline-block transition-colors",
    active ? "text-[#111111]" : "text-[#777777]",
    item.href && !active && "hover:text-[#111111]",
  );

  if (!item.href) {
    return (
      <button
        type="button"
        // Present but not yet usable: these need accounts, which do not exist.
        // Saying so out loud beats a control that silently does nothing.
        aria-disabled
        title="Bientôt — nécessite un compte"
        tabIndex={open ? 0 : -1}
        onClick={(e) => e.preventDefault()}
        className={cn(className, "cursor-default")}
      >
        {item.label}
      </button>
    );
  }

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      tabIndex={open ? 0 : -1}
      className={className}
    >
      {item.label}
    </Link>
  );
}
