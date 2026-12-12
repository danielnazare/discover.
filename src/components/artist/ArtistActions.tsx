"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { toggleFollowAction } from "@/lib/artist/actions";
import { ShareIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

/**
 * The two pills beside the artist name in `website.artistepage`.
 *
 * Both are light islands: translucent scrim, dark ink, unaffected by the page's
 * flood — the same rule as the transport pill.
 */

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
 * Follow, Spotify-style: the only way to keep an artist. Signed out, the
 * pill leads to sign-up instead of pretending to work. The optimistic state
 * flips instantly; the action's return value is what it settles on.
 */
export function FollowButton({
  artistSlug,
  initialFollowing,
  isAuthenticated,
}: {
  artistSlug: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [optimistic, setOptimistic] = useOptimistic(following);
  const [pending, startTransition] = useTransition();

  if (!isAuthenticated) {
    return (
      <Link href="/rejoindre" className={cn(PILL, "shrink-0 text-lg")}>
        follow
      </Link>
    );
  }

  function toggle() {
    startTransition(async () => {
      setOptimistic(!following);
      const next = await toggleFollowAction(artistSlug, !following);
      if (next !== null) setFollowing(next);
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={optimistic}
      className={cn(PILL, "shrink-0 text-lg")}
    >
      {optimistic ? "following" : "follow"}
    </button>
  );
}
