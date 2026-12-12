import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resolveFollowedArtists } from "@/lib/follows";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  return { title: `@${username} — discover.` };
}

/**
 * Public, like a Spotify profile: who this person follows, and their artist
 * page if they have one.
 */
export default async function ProfilePage({ params }: Props) {
  const { username } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username")
    .eq("username", username)
    .maybeSingle<{ id: string; username: string }>();
  if (!profile) notFound();

  const [{ data: follows }, { data: ownArtist }] = await Promise.all([
    supabase
      .from("follows")
      .select("artist_slug")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .returns<{ artist_slug: string }[]>(),
    supabase
      .from("artists")
      .select("name, slug")
      .eq("owner_id", profile.id)
      .eq("status", "published")
      .maybeSingle<{ name: string; slug: string }>(),
  ]);
  const followed = await resolveFollowedArtists((follows ?? []).map((f) => f.artist_slug));

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col px-16 pb-48 pt-32">
      <h1 className="text-[56px] font-semibold leading-[1.05]">@{profile.username}</h1>
      <p className="mt-4 font-light opacity-70">
        {followed.length} artiste{followed.length > 1 ? "s" : ""} suivi{followed.length > 1 ? "s" : ""}
        {ownArtist && (
          <>
            {" · fait aussi de la musique : "}
            <Link href={`/artistes/${ownArtist.slug}`} className="underline decoration-current/40 underline-offset-4">
              {ownArtist.name}
            </Link>
          </>
        )}
      </p>

      <section className="mt-12">
        <h2 className="text-2xl font-semibold">Suit</h2>
        {followed.length === 0 ? (
          <p className="mt-4 font-light opacity-60">Personne pour l&apos;instant.</p>
        ) : (
          <ul className="mt-6 flex flex-wrap gap-4">
            {followed.map(({ artist }) => (
              <li key={artist.id}>
                <Link href={`/artistes/${artist.slug}`} className="group block w-[var(--dc-card-w)]">
                  <div className="relative h-[240px] overflow-hidden rounded-pill bg-card">
                    {artist.imageUrl && (
                      <Image
                        src={artist.imageUrl}
                        alt=""
                        fill
                        sizes="180px"
                        className="object-cover mix-blend-luminosity transition-[mix-blend-mode] group-hover:mix-blend-normal"
                      />
                    )}
                  </div>
                  <p className="mt-2 truncate text-center font-light">{artist.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
