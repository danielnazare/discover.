import type { Metadata } from "next";
import { DISCOVERY_LISTENER_CEILING } from "@/lib/catalog";
import { SignUpForm } from "@/app/rejoindre/SignUpForm";

export const metadata: Metadata = {
  title: "Rejoindre — discover.",
};

/**
 * Target of the nav's "[join now]". La curation manuelle reste la règle pour
 * la galerie et l'accueil — s'inscrire ici publie sur sa propre page
 * artiste, pas sur les surfaces de découverte mises en avant à la main.
 */
export default function JoinPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-16 pb-48 pt-32">
      <div className="max-w-2xl">
        <h1 className="text-[56px] font-semibold leading-[1.05]">
          Publier sur discover.
        </h1>
        <p className="mt-6 text-lg font-light">
          Deux règles ne changent pas : ta musique reste sous une licence que tu choisis, et
          discover. arrête de te mettre en avant au-delà de{" "}
          {DISCOVERY_LISTENER_CEILING.toLocaleString("fr-FR")} auditeurs — c&apos;est le
          principe du site, pas une limite technique. La mise en avant sur la galerie reste
          curatée à la main ; s&apos;inscrire ici donne ta propre page artiste.
        </p>
      </div>

      <SignUpForm />
    </main>
  );
}
