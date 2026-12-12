"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { resendConfirmationAction, signUpAction } from "@/lib/auth/actions";
import { CTA, ERROR, FIELD, H1, LINK } from "@/components/auth/styles";
import { normalizeUsername } from "@/lib/username";

export function SignUpForm() {
  const [state, formAction, pending] = useActionState(signUpAction, null);
  const [restarted, setRestarted] = useState<typeof state>(null);

  if (state && "checkEmail" in state && state !== restarted) {
    return <CheckEmail email={state.checkEmail} onRestart={() => setRestarted(state)} />;
  }

  return <SignUpFields formAction={formAction} pending={pending} error={state && "error" in state ? state.error : null} />;
}

function SignUpFields({
  formAction,
  pending,
  error,
}: {
  formAction: (formData: FormData) => void;
  pending: boolean;
  error: string | null;
}) {
  const [username, setUsername] = useState("");
  const handle = normalizeUsername(username);

  return (
    <>
      <h1 className={H1}>Entre dans la galerie.</h1>
      <p className="mt-3 font-light">Garde les artistes que tu découvres, suis-les avant tout le monde.</p>

      <form action={formAction} className="mt-8 flex flex-col gap-5">
        <div>
          <input
            name="username"
            type="text"
            placeholder="Pseudo"
            required
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className={FIELD}
          />
          <p className="mt-1 text-xs font-light opacity-60">discover/profil/{handle || "ton-pseudo"}</p>
        </div>
        <input name="email" type="email" placeholder="Email" required autoComplete="email" className={FIELD} />
        <input
          name="password"
          type="password"
          placeholder="Mot de passe (8 caractères min.)"
          required
          minLength={8}
          autoComplete="new-password"
          className={FIELD}
        />

        {error && <p className={ERROR}>{error}</p>}

        <button type="submit" disabled={pending} className={CTA}>
          {pending ? "Création…" : "Créer mon compte"}
        </button>

        <p className="text-sm font-light opacity-70">
          Déjà un compte ?{" "}
          <Link href="/connexion" className={LINK}>
            Se connecter
          </Link>
          {" · "}Tu fais de la musique ? Tu pourras créer ta page artiste juste après.
        </p>
      </form>
    </>
  );
}

function CheckEmail({ email, onRestart }: { email: string; onRestart: () => void }) {
  const [state, formAction, pending] = useActionState(resendConfirmationAction, null);

  return (
    <>
      <p aria-hidden className="text-3xl">
        ✉︎
      </p>
      <h1 className={`${H1} mt-2`}>Plus qu&apos;un clic.</h1>
      <p className="mt-3 font-light">
        On a envoyé un lien à <strong className="font-semibold">{email}</strong>. Ouvre-le pour activer ton compte.
      </p>

      <form action={formAction} className="mt-8 flex flex-col gap-4">
        <input type="hidden" name="email" value={email} />
        {state && "error" in state && <p className={ERROR}>{state.error}</p>}
        {state && "sent" in state && <p className="text-sm font-light">Nouveau lien envoyé.</p>}
        <button type="submit" disabled={pending} className={CTA}>
          {pending ? "Envoi…" : "Renvoyer le lien"}
        </button>
        <p className="text-sm font-light opacity-70">
          Mauvaise adresse ?{" "}
          <button type="button" onClick={onRestart} className={LINK}>
            Recommencer
          </button>
        </p>
      </form>
    </>
  );
}
