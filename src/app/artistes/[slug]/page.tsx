import Image from "next/image";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { catalog, isUnderexposed } from "@/lib/catalog";
import { getSelfPublishedArtist } from "@/lib/catalog/self-published";
import { DeclareArtist } from "@/lib/pageCategory";
import { TrackRows } from "@/components/artist/TrackRows";
import { FollowButton, ShareButton } from "@/components/artist/ArtistActions";
import { createClient } from "@/lib/supabase/server";
import { BannerReveal } from "@/components/artist/BannerReveal";
import { PageReveal } from "@/components/artist/PageReveal";
import { formatListeners } from "@/lib/utils";

// Next 16: `params` is a Promise and must be awaited.
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const artist =
    (await catalog.getArtistBySlug(slug)) ?? (await getSelfPublishedArtist(slug))?.artist ?? null;
  if (!artist) return { title: "Artiste introuvable — discover." };

  return {
    title: `${artist.name} — discover.`,
    description: artist.tagline ?? artist.bio ?? undefined,
  };
}

/**
 * `website.artistepage`.
 *
 * The banner is a full stadium (radius = half its height, per the frame), the
 * name is 60px Archivo Regular, and section headings are 24px SemiBold.
 */
export default async function ArtistPage({ params }: Props) {
  const { slug } = await params;

  const curated = await catalog.getArtistBySlug(slug);
  // Curated (seeded) artists take priority; self-published artists live in
  // Supabase and never appear in the curated gallery driver, so there's no
  // slug collision to worry about between the two sources.
  const selfPublished = curated ? null : await getSelfPublishedArtist(slug);
  const artist = curated ?? selfPublished?.artist ?? null;
  if (!artist) notFound();

  // Deliberately not filtered by exposure: an artist who outgrew the discovery
  // ceiling keeps their page, they just stop being promoted.
  const [tracks, releases] = curated
    ? await Promise.all([
        catalog.listTracksByArtist(artist.id),
        catalog.listReleasesByArtist(artist.id),
      ])
    : [selfPublished!.tracks, selfPublished!.releases];

  const supabase = await createClient();
  const [{ data: claims }, { count: followers }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("artist_slug", slug),
  ]);
  const userId = claims?.claims.sub;
  const { data: ownFollow } = userId
    ? await supabase.from("follows").select("user_id").eq("user_id", userId).eq("artist_slug", slug).maybeSingle()
    : { data: null };

  return (
    <>
      {/* Floods the page with this artist's colour on arrival, before playback. */}
      <DeclareArtist artist={artist} />

      {/* The layout already clears the nav; the frame adds 32px on top of that. */}
      <div className="flex flex-col gap-10 pt-8">
        {artist.bannerUrl && (
          <BannerReveal slug={artist.slug}>
            <Image
              src={artist.bannerUrl}
              alt={artist.name}
              fill
              sizes="(max-width: 1440px) 100vw, 1309px"
              className="object-cover"
              priority
            />
          </BannerReveal>
        )}

        <PageReveal slug={artist.slug}>
          <header className="flex items-center gap-2">
            <h1 className="min-w-0 flex-1 truncate text-[60px] leading-none">
              {artist.name}
            </h1>
            <ShareButton artistName={artist.name} />
            <FollowButton
              key={String(Boolean(ownFollow))}
              artistSlug={artist.slug}
              initialFollowing={Boolean(ownFollow)}
              isAuthenticated={Boolean(userId)}
            />
          </header>

          {/*
           * Not in the frame, which only shows the name. Kept because the whole
           * premise of the site is *why* this artist is here — dropping it would
           * make every artist page interchangeable.
           */}
          <div className="max-w-3xl">
            {artist.tagline && (
              <p className="text-lg font-light">{artist.tagline}</p>
            )}
            {artist.bio && (
              <p className="mt-3 font-light opacity-80">{artist.bio}</p>
            )}
            <p className="mt-4 text-sm font-light opacity-60">
              {[
                artist.location,
                formatListeners(artist.discovery.listenersEstimate),
                followers ? `${followers} abonné${followers > 1 ? "s" : ""} sur discover.` : null,
                isUnderexposed(artist)
                  ? null
                  : "hors périmètre de mise en avant",
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>

          <section className="mt-8 flex flex-col gap-6">
            <h2 className="text-2xl font-semibold">Tracks</h2>
            <TrackRows tracks={tracks} />
          </section>

          {releases.length > 0 && (
            <section className="mt-8 flex flex-col gap-6">
              <h2 className="text-2xl font-semibold">Albums</h2>
              <ul className="flex flex-wrap gap-4">
                {releases.map((release) => (
                  <li key={release.id} className="shrink-0">
                    <div className="relative size-[200px] overflow-hidden rounded-lg bg-card">
                      {release.coverUrl && (
                        <Image
                          src={release.coverUrl}
                          alt={release.title}
                          fill
                          sizes="200px"
                          className="object-cover"
                        />
                      )}
                    </div>
                    <p className="mt-2 text-sm font-light">{release.title}</p>
                    <p className="text-sm font-light opacity-60">
                      {release.kind} · {release.releasedAt.slice(0, 4)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {artist.links.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-6 text-sm font-light">
              {artist.links.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline decoration-current/40 underline-offset-4 hover:decoration-current"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </PageReveal>
      </div>
    </>
  );
}
