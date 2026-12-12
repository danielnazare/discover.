"use client";

import { useActionState } from "react";
import { updatePasswordAction } from "@/lib/auth/actions";
import { CTA, ERROR, FIELD } from "@/components/auth/styles";

export function NewPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePasswordAction, null);

  return (
    <form action={formAction} className="mt-8 flex flex-col gap-5">
      <input
        name="password"
        type="password"
        placeholder="Nouveau mot de passe (8 caractères min.)"
        required
        minLength={8}
        autoComplete="new-password"
        className={FIELD}
      />
      {state && "error" in state && <p className={ERROR}>{state.error}</p>}
      <button type="submit" disabled={pending} className={CTA}>
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
