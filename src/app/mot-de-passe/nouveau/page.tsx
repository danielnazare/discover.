import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { createClient } from "@/lib/supabase/server";
import { NewPasswordForm } from "@/app/mot-de-passe/nouveau/NewPasswordForm";

export const metadata: Metadata = {
  title: "Nouveau mot de passe — discover.",
};

/** Reached from the reset email, via /auth/confirm which opened the session. */
export default async function NewPasswordPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/connexion?error=confirmation");

  return (
    <AuthShell title="Nouveau mot de passe.">
      <NewPasswordForm />
    </AuthShell>
  );
}
