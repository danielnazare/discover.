"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/slug";
import { catalog } from "@/lib/catalog";
import type { LicenseCode } from "@/lib/types";

export type CreateArtistState = { error: string } | null;

/**
 * Attaches the one artist page an account may own (`artists.owner_id` is
 * unique). Runs under RLS — the "owners create own artist row" policy only
 * lets a user insert a row they own.
 */
export async function createArtistAction(
  _prevState: CreateArtistState,
  formData: FormData,
): Promise<CreateArtistState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Le nom d'artiste est obligatoire." };

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Session expirée, reconnecte-toi." };

  const baseSlug = slugify(name) || "artiste";
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    // Curated artists live in the local catalogue and win the artist route,
    // so their slugs must count as taken too.
    if (await catalog.getArtistBySlug(slug)) continue;

    const { error } = await supabase.from("artists").insert({ owner_id: userId, slug, name });
    if (!error) {
      revalidatePath("/compte");
      return null;
    }
    if (error.code !== "23505") return { error: "Impossible de créer la page artiste." };
    // 23505 is either a slug collision (retry) or an artist row already
    // owned by this user — the next attempt with a fresh slug tells them apart.
    const { data: existing } = await supabase.from("artists").select("id").eq("owner_id", userId).maybeSingle();
    if (existing) return { error: "Tu as déjà une page artiste." };
  }
  return { error: "Impossible de générer une URL unique." };
}

export type CreateTrackState = { error: string } | { ok: true } | null;

const LICENSE_CODES: LicenseCode[] = [
  "cc0",
  "cc-by",
  "cc-by-sa",
  "cc-by-nc",
  "cc-by-nc-sa",
  "all-rights-reserved",
];

/**
 * Inserts the track row after the file already landed in Blob (see
 * AddTrackForm — the upload itself goes straight from the browser to
 * `/api/blob/upload`, not through this action, to stay under the Server
 * Action body-size ceiling). RLS re-checks ownership regardless of what the
 * client claims; this action's own checks exist to fail with a readable
 * message before hitting the database.
 */
export async function createTrackAction(
  _prevState: CreateTrackState,
  formData: FormData,
): Promise<CreateTrackState> {
  const title = String(formData.get("title") ?? "").trim();
  const license = String(formData.get("license") ?? "");
  const audioUrl = String(formData.get("audioUrl") ?? "");
  const durationSec = Number(formData.get("durationSec"));
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);

  if (!title) return { error: "Le titre est obligatoire." };
  if (!audioUrl) return { error: "Le fichier audio n'a pas été reçu." };
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    return { error: "Durée du morceau invalide." };
  }
  if (!LICENSE_CODES.includes(license as LicenseCode)) {
    return { error: "Licence invalide." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return { error: "Session expirée, reconnecte-toi." };

  const { data: artist, error: artistError } = await supabase
    .from("artists")
    .select("id, slug")
    .eq("owner_id", userId)
    .single<{ id: string; slug: string }>();
  if (artistError || !artist) return { error: "Profil artiste introuvable." };

  const baseSlug = slugify(title) || "morceau";
  let inserted = false;
  let lastError: { code?: string } | null = null;
  for (let attempt = 0; attempt < 5 && !inserted; attempt++) {
    const slug = attempt === 0 ? baseSlug : `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const { error: insertError } = await supabase.from("tracks").insert({
      owner_id: userId,
      artist_id: artist.id,
      slug,
      title,
      license,
      tags,
      duration_sec: Math.round(durationSec),
      audio_url: audioUrl,
    });
    if (!insertError) {
      inserted = true;
    } else if (insertError.code !== "23505") {
      lastError = insertError;
      break;
    }
  }

  if (!inserted) {
    return { error: lastError ? "Impossible d'ajouter le morceau." : "Impossible de générer une URL unique." };
  }

  revalidatePath("/compte");
  revalidatePath(`/artistes/${artist.slug}`);
  return { ok: true };
}

/**
 * Follow / unfollow by artist slug — works for curated artists (local
 * catalogue) and self-published ones alike. RLS pins `user_id` to the
 * caller; the return value is the new state so the button can settle on it.
 */
export async function toggleFollowAction(artistSlug: string, follow: boolean): Promise<boolean | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  const { error } = follow
    ? await supabase.from("follows").upsert({ user_id: userId, artist_slug: artistSlug }, { ignoreDuplicates: true })
    : await supabase.from("follows").delete().eq("user_id", userId).eq("artist_slug", artistSlug);
  if (error) return !follow;

  revalidatePath(`/artistes/${artistSlug}`);
  revalidatePath("/nouveautes");
  return follow;
}
