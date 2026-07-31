import type { Metadata } from "next";
import { DISCOVERY_LISTENER_CEILING } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Rejoindre — discover.",
};

/**
 * Target of the nav's "[join now]". A stub: artist signup needs auth, upload and
 * moderation, none of which exist yet. It states the terms rather than
 * pretending to collect anything, so the nav link is not a dead end.
 */
export default function JoinPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-16 pb-48 pt-32">
      <div className="max-w-2xl">
        <h1 className="text-[56px] font-semibold leading-[1.05]">
          Publier sur discover.
        </h1>
        <p className="mt-6 text-lg font-light">
          Les inscriptions ne sont pas encore ouvertes. Le catalogue est pour l&apos;instant
          entièrement curaté à la main.
        </p>
        <p className="mt-4 font-light opacity-70">
          Quand elles ouvriront, deux règles ne changeront pas : votre musique reste sous une
          licence que vous choisissez, et discover. arrête de vous mettre en avant au-delà de{" "}
          {DISCOVERY_LISTENER_CEILING.toLocaleString("fr-FR")} auditeurs — c&apos;est le
          principe du site, pas une limite technique.
        </p>
      </div>
    </main>
  );
}
