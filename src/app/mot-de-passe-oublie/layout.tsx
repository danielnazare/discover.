import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";

export const metadata: Metadata = {
  title: "Mot de passe oublié — discover.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <AuthShell title="Mot de passe oublié." subtitle="On t'envoie un lien pour en choisir un nouveau.">
      {children}
    </AuthShell>
  );
}
