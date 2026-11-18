import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/utils";
import { LICENSES } from "@/lib/licenses";
import { AddTrackForm } from "@/app/compte/AddTrackForm";

export const metadata: Metadata = {
  title: "Compte — discover.",
};

type TrackRow = { id: string; title: string; duration_sec: number; license: string };

export default async function AccountPage() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/connexion");

  const { data: artist } = await supabase
    .from("artists")
    .select("id, name, slug")
    .eq("owner_id", userId)
    .single<{ id: string; name: string; slug: string }>();
  if (!artist) redirect("/connexion");

  const { data: tracks } = await supabase
    .from("tracks")
    .select("id, title, duration_sec, license")
    .eq("artist_id", artist.id)
    .order("created_at", { ascending: false })
    .returns<TrackRow[]>();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-16 pb-48 pt-32">
      <div className="max-w-2xl">
        <h1 className="text-[56px] font-semibold leading-[1.05]">{artist.name}</h1>
        <p className="mt-4 font-light opacity-70">
          Ta page :{" "}
          <a href={`/artistes/${artist.slug}`} className="underline decoration-current/40 underline-offset-4">
            /artistes/{artist.slug}
          </a>
        </p>
      </div>

      <section className="mt-12 max-w-2xl">
        <h2 className="text-2xl font-semibold">Tes morceaux</h2>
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
        <h2 className="text-2xl font-semibold">Ajouter un morceau</h2>
        <AddTrackForm />
      </section>
    </main>
  );
}
