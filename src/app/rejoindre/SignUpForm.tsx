"use client";

import Link from "next/link";
import { useActionState } from "react";
import { signUpAction } from "@/lib/auth/actions";

const FIELD =
  "w-full border-b border-current/20 bg-transparent py-2 font-light outline-none placeholder:text-current/40 focus:border-current/60";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, null);

  if (state && "checkEmail" in state) {
    return (
      <p className="mt-10 max-w-2xl text-lg font-light">
        Vérifie ta boîte mail : un lien de confirmation vient d&apos;être envoyé pour activer ton
        compte.
      </p>
    );
  }

  return (
    <form action={formAction} className="mt-10 flex max-w-sm flex-col gap-6">
      <input name="name" type="text" placeholder="Nom d'artiste" required className={FIELD} />
      <input name="email" type="email" placeholder="Email" required className={FIELD} />
      <input
        name="password"
        type="password"
        placeholder="Mot de passe (8 caractères min.)"
        required
        minLength={8}
        className={FIELD}
      />

      {state && "error" in state && (
        <p className="text-sm text-[#b3271f]">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="dc-glass mt-2 self-start rounded-pill bg-[var(--dc-player-fill)] px-8 py-3 text-[#111111] transition-opacity hover:opacity-80 disabled:opacity-50"
      >
        {pending ? "Création…" : "Publier sur discover."}
      </button>

      <p className="text-sm font-light opacity-70">
        Déjà inscrit·e ?{" "}
        <Link href="/connexion" className="underline decoration-current/40 underline-offset-4">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
