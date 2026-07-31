import Link from "next/link";
import type { Metadata } from "next";
import { catalog, DISCOVERY_LISTENER_CEILING } from "@/lib/catalog";
import { formatListeners } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Artistes — discover.",
};

export default async function ArtistsPage() {
  const artists = await catalog.listArtists();

  return (
    <div className="flex flex-col gap-8">
      <header className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Artistes</h1>
        <p className="mt-3 text-sm text-ink/70">
          Tous en dessous de {DISCOVERY_LISTENER_CEILING.toLocaleString("fr-FR")} auditeurs
          estimés. Au-dessus, on arrête de les pousser : leur page reste, la mise en avant
          s&apos;arrête.
        </p>
      </header>

      <ul className="divide-y divide-ink/15">
        {artists.map((artist) => (
          <li key={artist.id}>
            <Link
              href={`/artistes/${artist.slug}`}
              className="-mx-2 flex items-baseline justify-between gap-4 rounded px-2 py-4 transition-colors hover:bg-ink/5"
            >
              <div className="min-w-0">
                <p className="font-medium">{artist.name}</p>
                {artist.tagline && (
                  <p className="mt-1 truncate text-sm text-ink/70">{artist.tagline}</p>
                )}
              </div>
              <span className="shrink-0 font-mono text-[10px] uppercase tracking-wide text-ink/50">
                {formatListeners(artist.discovery.listenersEstimate)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
