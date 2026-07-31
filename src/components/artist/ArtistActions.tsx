"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { ShareIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The two pills beside the artist name in `website.artistepage`.
 *
 * Both are light islands: translucent scrim, dark ink, unaffected by the page's
 * flood — the same rule as the transport pill.
 */

const FAVORITES_KEY = "dc:favorites";

/** Shared shape so the two pills stay identical, as they are in the frame. */
const PILL =
  "dc-glass relative flex items-center justify-center rounded-pill bg-[var(--dc-player-fill)] p-4 text-[#111111] transition-opacity hover:opacity-80";

export function ShareButton({ artistName }: { artistName: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = window.location.href;

    // The native sheet is the better experience where it exists, and the user
    // still confirms the destination there. Clipboard is the fallback.
    if (navigator.share) {
      try {
        await navigator.share({ title: `${artistName} — discover.`, url });
        return;
      } catch {
        // Dismissed, or the sheet is unavailable: fall through to copying.
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied — nothing useful left to try.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={`Partager ${artistName}`}
      className={cn(PILL, "shrink-0")}
    >
      {copied ? (
        <span className="text-xs">Lien copié</span>
      ) : (
        <ShareIcon className="size-4" />
      )}
    </button>
  );
}

/**
 * Favourites live in `localStorage` for now.
 *
 * Deliberately a real, working toggle rather than a decorative button: it is
 * honest about being device-local until accounts exist, and the stored ids
 * migrate to a user row later without changing this component's contract.
 */
/** Fired on the same tab, since `storage` only notifies the *other* tabs. */
const FAVORITES_EVENT = "dc:favorites-changed";

function subscribeToFavorites(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(FAVORITES_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(FAVORITES_EVENT, onChange);
  };
}

export function FavoriteButton({ artistId }: { artistId: string }) {
  /*
   * Read through `useSyncExternalStore`: localStorage is exactly the "external
   * system" it exists for. The snapshot is a boolean rather than the array, so
   * it stays referentially stable between reads — returning a fresh array here
   * would loop forever.
   */
  const favorited = useSyncExternalStore(
    subscribeToFavorites,
    useCallback(() => readFavorites().includes(artistId), [artistId]),
    () => false,
  );

  function toggle() {
    const next = favorited
      ? readFavorites().filter((id) => id !== artistId)
      : [...readFavorites(), artistId];

    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    } catch {
      // Private browsing or a full quota: nothing to persist, and the snapshot
      // below will simply report the unchanged value.
    }
    window.dispatchEvent(new Event(FAVORITES_EVENT));
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={favorited}
      className={cn(PILL, "shrink-0 text-lg")}
    >
      {favorited ? "in favorites" : "add to favorite"}
    </button>
  );
}

function readFavorites(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    // Guard against a hand-edited or stale value shaped differently.
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === "string") : [];
  } catch {
    return [];
  }
}
