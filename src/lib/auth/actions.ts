"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { USERNAME_PATTERN, normalizeUsername } from "@/lib/username";

/**
 * Origin for building email redirect links. Works locally (host header is
 * `localhost:3001`) and on Vercel (`x-forwarded-*` is set by the platform)
 * without hardcoding a domain.
 */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export type AuthActionState =
  | { error: string }
  | { checkEmail: string }
  | { sent: true }
  | null;

// Supabase's own messages are English and sometimes technical; map the ones
// a person can act on, fall back to a generic message for the rest.
const AUTH_ERRORS: Record<string, string> = {
  email_address_invalid: "Cette adresse email n'est pas acceptée.",
  validation_failed: "Adresse email invalide.",
  weak_password: "Mot de passe trop faible.",
  same_password: "Choisis un mot de passe différent de l'ancien.",
  over_email_send_rate_limit: "Trop d'emails envoyés en ce moment, réessaie dans une heure.",
  over_request_rate_limit: "Trop de tentatives, réessaie dans quelques minutes.",
  signup_disabled: "Les inscriptions sont fermées pour le moment.",
  email_not_confirmed: "Confirme d'abord ton adresse : ouvre le lien reçu par email.",
};

const authError = (code: string | undefined, fallback: string) =>
  ({ error: AUTH_ERRORS[code ?? ""] ?? fallback }) as const;

/**
 * Creates the auth user only. Its `profiles` row is inserted by the
 * `on_auth_user_created` trigger from the `username` metadata — there is no
 * session yet when email confirmation is on, so nothing here can write
 * under RLS. The availability check is a courtesy for a readable error; the
 * unique constraint is what actually holds.
 */
export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!USERNAME_PATTERN.test(username)) {
    return { error: "Pseudo : 3 à 30 caractères, lettres, chiffres ou _." };
  }
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const supabase = await createClient();
  const { data: taken } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();
  if (taken) return { error: "Ce pseudo est déjà pris." };

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { username },
      emailRedirectTo: `${await requestOrigin()}/auth/confirm`,
    },
  });
  // A trigger failure (username taken in a race) surfaces as a generic
  // "Database error saving new user" with no specific code.
  if (error) return authError(error.code, "L'inscription a échoué. Réessaie.");

  if (!data.session) return { checkEmail: email };
  redirect("/");
}

export async function resendConfirmationAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${await requestOrigin()}/auth/confirm` },
  });
  if (error) return authError(error.code, "Impossible de renvoyer le lien. Réessaie.");
  return { sent: true };
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return error.code === "email_not_confirmed"
      ? authError(error.code, "")
      : { error: "Email ou mot de passe incorrect." };
  }

  redirect("/");
}

/**
 * Always reports success, whether or not the address has an account, so the
 * form can't be used to probe who is registered.
 */
export async function requestPasswordResetAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Indique ton email." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await requestOrigin()}/auth/confirm?next=/mot-de-passe/nouveau`,
  });
  if (error?.code?.startsWith("over_")) return authError(error.code, "");
  return { sent: true };
}

/** Runs on the session the reset link opened via /auth/confirm. */
export async function updatePasswordAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return { error: "Le lien a expiré. Redemande un email." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return authError(error.code, "Impossible de changer le mot de passe.");

  redirect("/");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export type UsernameState = { error: string } | { ok: string } | null;

/** RLS pins the row to the caller; the unique index decides availability. */
export async function updateUsernameAction(
  _prevState: UsernameState,
  formData: FormData,
): Promise<UsernameState> {
  const username = normalizeUsername(String(formData.get("username") ?? ""));
  if (!USERNAME_PATTERN.test(username)) {
    return { error: "Pseudo : 3 à 30 caractères, lettres, chiffres ou _." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Session expirée, reconnecte-toi." };

  const { error } = await supabase.from("profiles").update({ username }).eq("id", userId);
  if (error) {
    return { error: error.code === "23505" ? "Ce pseudo est déjà pris." : "Impossible de changer le pseudo." };
  }

  revalidatePath("/compte");
  return { ok: username };
}
