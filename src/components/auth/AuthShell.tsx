import Image from "next/image";
import { catalog } from "@/lib/catalog";
import { H1 } from "@/components/auth/styles";

/**
 * Direction B from the sign-up brainstorm: the real gallery drifts slowly
 * behind, in luminosity, and the form floats over it in a glass panel. Same
 * décor for every account screen (sign-up, sign-in, password reset), so
 * entering discover. feels like walking into a place that's already lived in.
 */
export async function AuthShell({
  title,
  subtitle,
  children,
}: {
  /** Omitted when the form swaps its own heading (sign-up → check email). */
  title?: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  const artists = (await catalog.listArtists()).filter((a) => a.imageUrl);
  // Enough cards to overflow the viewport, then doubled below so the -50%
  // translate loops without a seam.
  const wall = Array.from({ length: Math.ceil(16 / Math.max(artists.length, 1)) }, () => artists).flat();

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 pb-48 pt-32">
      <div aria-hidden className="pointer-events-none absolute inset-[-10%_-5%] -rotate-[4deg]">
        <div className="dc-auth-wall flex h-full w-max items-center gap-4 bg-surface">
          {[...wall, ...wall].map((artist, i) => (
            <div
              key={i}
              className="relative h-[70%] w-[var(--dc-card-w)] shrink-0 overflow-hidden rounded-pill bg-card opacity-85 mix-blend-luminosity"
            >
              <Image src={artist.imageUrl!} alt="" fill sizes="180px" className="object-cover" />
            </div>
          ))}
        </div>
      </div>

      <section className="dc-glass relative w-full max-w-md rounded-[32px] bg-[color-mix(in_srgb,var(--dc-surface)_70%,transparent)] px-10 py-10">
        {title && <h1 className={H1}>{title}</h1>}
        {subtitle && <p className="mt-3 font-light">{subtitle}</p>}
        {children}
      </section>
    </main>
  );
}
