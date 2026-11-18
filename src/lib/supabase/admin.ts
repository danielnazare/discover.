import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client — bypasses RLS entirely. Never import this from a
 * `"use client"` file or expose `SUPABASE_SECRET_KEY` to the browser.
 *
 * Used exactly once in this codebase: provisioning the one `artists` row a
 * new sign-up owns, before any session/RLS context exists for that user.
 * Every other mutation goes through the regular server client so RLS stays
 * the real security boundary.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SECRET_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
