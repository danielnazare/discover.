import { createClient } from "@supabase/supabase-js";

/**
 * Daily Vercel Cron (see vercel.json). Supabase's free tier pauses a project
 * after ~7 days without database activity; one tiny read a day prevents it.
 * Uses the publishable key: the query only touches public, RLS-readable rows.
 */
export async function GET(request: Request) {
  // Vercel sends `Authorization: Bearer $CRON_SECRET` when that env var is set.
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { error } = await supabase.from("artists").select("id").limit(1);

  // A 500 shows up as a failed run in the Vercel Cron dashboard.
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
