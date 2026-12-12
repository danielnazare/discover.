import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignUpForm } from "@/app/rejoindre/SignUpForm";

export const metadata: Metadata = {
  title: "Rejoindre — discover.",
};

/**
 * Target of the nav's "[join now]". One account for everyone, Spotify-style:
 * an artist page is attached afterwards from /compte, not chosen here.
 */
export default function JoinPage() {
  return (
    <AuthShell>
      <SignUpForm />
    </AuthShell>
  );
}
