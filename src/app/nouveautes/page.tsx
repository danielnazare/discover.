import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveFollowedArtists } from "@/lib/follows";
import { TrackRows } from "@/components/artist/TrackRows";

export const metadata: Metadata = {
  title: "Nouveautés — discover.",
};

const LIMIT = 60;

/**
 * Release Radar, minus the email: the latest tracks from the artists you
 * follow. In-app only until a domain + Resend exist (see project memory).
 */
export default async function NewReleasesPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/connexion");

  const { data: follows } = await supabase
    .from("follows")
    .select("artist_slug")
    .eq("user_id", userId)
    .returns<{ artist_slug: string }[]>();
  const followed = await resolveFollowedArtists((follows ?? []).map((f) => f.artist_slug));

  // ponytail: loads every track of every followed artist then sorts; fine at
  // this catalogue size, move to a SQL view once follows count in the hundreds.
  const tracks = followed
    .flatMap((f) => f.tracks)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, LIMIT);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-16 pb-48 pt-32">
      <h1 className="text-[56px] font-semibold leading-[1.05]">Nouveautés</h1>
      <p className="mt-4 font-light opacity-70">Les derniers morceaux des artistes que tu suis.</p>

      <section className="mt-12">
        {followed.length === 0 ? (
          <p className="font-light opacity-70">
            Tu ne suis personne pour l&apos;instant.{" "}
            <Link href="/" className="underline decoration-current/40 underline-offset-4">
              Va faire un tour dans la galerie
            </Link>
            .
          </p>
        ) : (
          <TrackRows tracks={tracks} />
        )}
      </section>
    </main>
  );
}
