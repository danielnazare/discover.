"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signInAction } from "@/lib/auth/actions";
import { CTA, ERROR, FIELD, LINK } from "@/components/auth/styles";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <input name="email" type="email" placeholder="Email" required autoComplete="email" className={FIELD} />
      <input
        name="password"
        type="password"
        placeholder="Mot de passe"
        required
        autoComplete="current-password"
        className={FIELD}
      />

      {state && "error" in state && <p className={ERROR}>{state.error}</p>}

      <button type="submit" disabled={pending} className={CTA}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>

      <p className="text-sm font-light opacity-70">
        Pas encore de compte ?{" "}
        <Link href="/rejoindre" className={LINK}>
          Rejoindre discover.
        </Link>
        {" · "}
        <Link href="/mot-de-passe-oublie" className={LINK}>
          Mot de passe oublié
        </Link>
      </p>
    </form>
  );
}
