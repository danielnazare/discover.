/**
 * Container for the artist routes.
 *
 * The home gallery is full-bleed and centres itself, so the root layout adds no
 * padding at all. Everything under /artistes needs the frame's 64px measure,
 * clearance for the fixed nav (32px offset + 72px tall = 104px) and room at the
 * bottom for the transport pill.
 */
export default function ArtistesLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[1440px] px-16 pb-56 pt-[104px]">{children}</main>
  );
}
