import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/app/connexion/SignInForm";

export const metadata: Metadata = {
  title: "Connexion — discover.",
};

type Props = { searchParams: Promise<{ error?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[1440px] flex-col justify-center px-16 pb-48 pt-32">
      <div className="max-w-2xl">
        <h1 className="text-[56px] font-semibold leading-[1.05]">Se connecter</h1>
        <p className="mt-6 text-lg font-light">
          Pas encore de compte ?{" "}
          <Link href="/rejoindre" className="underline decoration-current/40 underline-offset-4">
            Publier sur discover.
          </Link>
        </p>
        {error === "confirmation" && (
          <p className="mt-4 text-sm text-[#b3271f]">
            Le lien de confirmation est invalide ou a expiré. Réessaie de t&apos;inscrire, ou
            connecte-toi si ton compte est déjà confirmé.
          </p>
        )}
      </div>

      <SignInForm />
    </main>
  );
}
