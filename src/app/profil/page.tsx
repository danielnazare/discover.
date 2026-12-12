import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** The menu's "Profile" entry: lands on your own public profile. */
export default async function OwnProfile() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/connexion");

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", userId).single();
  redirect(profile ? `/profil/${profile.username}` : "/compte");
}
