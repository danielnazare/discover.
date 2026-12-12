import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/utils";
import { LICENSES } from "@/lib/licenses";
import { AddTrackForm } from "@/app/compte/AddTrackForm";
import { CreateArtistForm } from "@/app/compte/CreateArtistForm";
import { UsernameForm } from "@/app/compte/UsernameForm";
import { LINK } from "@/components/auth/styles";

export const metadata: Metadata = {
  title: "Compte — discover.",
};

type TrackRow = { id: string; title: string; duration_sec: number; license: string };

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/connexion");

  const [{ data: profile }, { data: artist }] = await Promise.all([
    supabase.from("profiles").select("username").eq("id", userId).single<{ username: string }>(),
    supabase
      .from("artists")
      .select("id, name, slug")
      .eq("owner_id", userId)
      .maybeSingle<{ id: string; name: string; slug: string }>(),
  ]);
  if (!profile) redirect("/connexion");

  const { data: tracks } = artist
    ? await supabase
        .from("tracks")
        .select("id, title, duration_sec, license")
        .eq("artist_id", artist.id)
        .order("created_at", { ascending: false })
        .returns<TrackRow[]>()
    : { data: null };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-16 pb-48 pt-32">
      <div className="max-w-2xl">
        <UsernameForm username={profile.username} />
        <p className="mt-4 flex gap-6 font-light">
          <a href={`/profil/${profile.username}`} className={LINK}>
            Mon profil public
          </a>
          <a href="/nouveautes" className={LINK}>
            Nouveautés de mes artistes
          </a>
        </p>
      </div>

      {artist ? (
        <>
          <section className="mt-16 max-w-2xl">
            <h2 className="text-2xl font-semibold">Ma page artiste : {artist.name}</h2>
            <p className="mt-2 font-light opacity-70">
              <a href={`/artistes/${artist.slug}`} className={LINK}>
                /artistes/{artist.slug}
              </a>
            </p>
          </section>

          <section className="mt-12 max-w-2xl">
            <h3 className="text-xl font-semibold">Tes morceaux</h3>
            {tracks && tracks.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2">
                {tracks.map((track) => (
                  <li
                    key={track.id}
                    className="flex items-center justify-between border-b border-current/10 py-3 font-light"
                  >
                    <span>{track.title}</span>
                    <span className="text-sm opacity-60">
                      {formatDuration(track.duration_sec)} · {LICENSES[track.license as keyof typeof LICENSES]?.label}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 font-light opacity-60">Aucun morceau pour l&apos;instant.</p>
            )}
          </section>

          <section className="mt-12 max-w-sm">
            <h3 className="text-xl font-semibold">Ajouter un morceau</h3>
            <AddTrackForm />
          </section>
        </>
      ) : (
        <section className="mt-16 max-w-sm">
          <h2 className="text-2xl font-semibold">Tu fais de la musique ?</h2>
          <p className="mt-2 font-light opacity-70">
            Crée ta page artiste pour publier tes morceaux sur discover. Un compte, une page.
          </p>
          <CreateArtistForm />
        </section>
      )}
    </main>
  );
}
