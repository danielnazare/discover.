import { catalog } from "@/lib/catalog";
import { ArtistGallery } from "@/components/gallery/ArtistGallery";

/**
 * `website.home` / `website.playing` — the same screen in two states.
 *
 * One card per artist, showing their most recent track. Clicking a card makes
 * the whole row the playback queue, so next/previous walk the gallery.
 */
export default async function HomePage() {
  const artists = await catalog.listArtists();

  const leadTracks = (
    await Promise.all(artists.map((a) => catalog.listTracksByArtist(a.id)))
  )
    .map((tracks) => tracks[0])
    .filter((track) => track !== undefined);

  return <ArtistGallery tracks={leadTracks} />;
}
