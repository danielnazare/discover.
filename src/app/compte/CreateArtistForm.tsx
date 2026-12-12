"use client";

import { useActionState } from "react";
import { createArtistAction } from "@/lib/artist/actions";
import { CTA, ERROR, FIELD } from "@/components/auth/styles";

export function CreateArtistForm() {
  const [state, formAction, pending] = useActionState(createArtistAction, null);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-5">
      <input name="name" type="text" placeholder="Nom d'artiste" required className={FIELD} />
      {state && <p className={ERROR}>{state.error}</p>}
      <button type="submit" disabled={pending} className={CTA}>
        {pending ? "Création…" : "Créer ma page artiste"}
      </button>
    </form>
  );
}
