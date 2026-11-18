"use client";

import { useActionState } from "react";
import { signInAction } from "@/lib/auth/actions";

const FIELD =
  "w-full border-b border-current/20 bg-transparent py-2 font-light outline-none placeholder:text-current/40 focus:border-current/60";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, null);

  return (
    <form action={formAction} className="mt-10 flex max-w-sm flex-col gap-6">
      <input name="email" type="email" placeholder="Email" required className={FIELD} />
      <input name="password" type="password" placeholder="Mot de passe" required className={FIELD} />

      {state && "error" in state && (
        <p className="text-sm text-[#b3271f]">{state.error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="dc-glass mt-2 self-start rounded-pill bg-[var(--dc-player-fill)] px-8 py-3 text-[#111111] transition-opacity hover:opacity-80 disabled:opacity-50"
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
