"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slug";

/**
 * Origin for building `emailRedirectTo`. Works locally (host header is
 * `localhost:3001`) and on Vercel (`x-forwarded-*` is set by the platform)
 * without hardcoding a domain.
 */
async function requestOrigin(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const protocol = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

export type AuthActionState = { error: string } | { checkEmail: true } | null;

// Supabase's own messages are English and sometimes technical; map the ones
// an artist can act on, fall back to a generic message for the rest.
const SIGN_UP_ERRORS: Record<string, string> = {
  email_address_invalid: "Cette adresse email n'est pas acceptée.",
  validation_failed: "Adresse email invalide.",
  weak_password: "Mot de passe trop faible.",
  over_email_send_rate_limit: "Trop d'inscriptions en ce moment, réessaie dans une heure.",
  over_request_rate_limit: "Trop de tentatives, réessaie dans quelques minutes.",
  signup_disabled: "Les inscriptions sont fermées pour le moment.",
};

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" && error !== null && "code" in error && error.code === "23505";

/**
 * Creates the auth user, then the one `artists` row it owns, using the
 * service-role client — sign-up may not return a session (email
 * confirmation can be required), so there is no authenticated RLS context
 * to insert as yet. This is the one place in the app that bypasses RLS for
 * a write.
 */
export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!name) return { error: "Le nom d'artiste est obligatoire." };
  if (password.length < 8) return { error: "Le mot de passe doit faire au moins 8 caractères." };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${await requestOrigin()}/auth/confirm` },
  });
  if (error) return { error: SIGN_UP_ERRORS[error.code ?? ""] ?? "L'inscription a échoué. Réessaie." };
  if (!data.user) return { error: "L'inscription a échoué. Réessaie." };

  const admin = createAdminClient();
  const baseSlug = slugify(name) || "artiste";

  let inserted = false;
  for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const { error: insertError } = await admin.from("artists").insert({
      owner_id: data.user.id,
      slug,
      name,
    });
    if (!insertError) {
      inserted = true;
    } else if (!isUniqueViolation(insertError)) {
      // Not a slug collision — likely this email already owns an artist row
      // (e.g. a duplicate sign-up Supabase obfuscated as success to avoid
      // enumeration). Fall through to the same "check your email" message
      // either way, so we never confirm or deny an account's existence.
      break;
    }
  }

  if (!data.session) return { checkEmail: true };

  redirect("/compte");
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Email ou mot de passe incorrect." };

  redirect("/compte");
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
