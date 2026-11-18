import { type EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/**
 * Landing point for the confirmation-email link. `@supabase/ssr` forces
 * `flowType: "pkce"`. With the *default* "Confirm signup" email template
 * (GoTrue's own hosted /verify endpoint), that means the link redirects
 * here with `?code=...`, exchanged via `exchangeCodeForSession`. If the
 * dashboard template is ever customized to link straight to this route
 * with `token_hash`/`type` instead (see
 * https://supabase.com/docs/guides/auth/server-side/email-based-auth-with-pkce-flow-for-ssr),
 * `verifyOtp` handles that case too — no template change required either way.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  // Same-origin paths only — `//evil.com` or `https://…` would be an open redirect.
  const nextParam = searchParams.get("next");
  const next = nextParam?.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/compte";

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) redirect(next);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) redirect(next);
  }

  redirect("/connexion?error=confirmation");
}
