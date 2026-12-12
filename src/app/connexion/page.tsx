import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ERROR } from "@/components/auth/styles";
import { SignInForm } from "@/app/connexion/SignInForm";

export const metadata: Metadata = {
  title: "Connexion — discover.",
};

type Props = { searchParams: Promise<{ error?: string }> };

export default async function SignInPage({ searchParams }: Props) {
  const { error } = await searchParams;

  return (
    <AuthShell title="Content de te revoir.">
      {error === "confirmation" && (
        <p className={`${ERROR} mt-4`}>
          Le lien est invalide ou a expiré. Connecte-toi si ton compte est déjà confirmé, ou
          redemande un email.
        </p>
      )}
      <SignInForm />
    </AuthShell>
  );
}
