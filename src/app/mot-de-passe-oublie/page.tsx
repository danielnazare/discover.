"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordResetAction } from "@/lib/auth/actions";
import { CTA, ERROR, FIELD, LINK } from "@/components/auth/styles";

/** Client form only; the décor comes from ./layout.tsx (AuthShell is a server component). */
export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordResetAction, null);

  if (state && "sent" in state) {
    return (
      <p className="mt-6 font-light">
        Si un compte existe pour cette adresse, un lien pour choisir un nouveau mot de passe vient de
        partir. Pense à regarder tes spams.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <input name="email" type="email" placeholder="Email" required autoComplete="email" className={FIELD} />
      {state && "error" in state && <p className={ERROR}>{state.error}</p>}
      <button type="submit" disabled={pending} className={CTA}>
        {pending ? "Envoi…" : "Recevoir un lien"}
      </button>
      <p className="text-sm font-light opacity-70">
        <Link href="/connexion" className={LINK}>
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}
