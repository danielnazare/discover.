import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { AudioEngine } from "@/components/player/AudioEngine";
import { PlayerBar } from "@/components/player/PlayerBar";
import { SurfaceFlood } from "@/components/SurfaceFlood";
import { Nav } from "@/components/Nav";
import { MenuPanel } from "@/components/MenuPanel";
import { Preloader } from "@/components/Preloader";
import { createClient } from "@/lib/supabase/server";

// Archivo, per the Figma type styles: SemiBold (600) for the wordmark and nav,
// Light (300) for the now-playing caption.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["300", "400", "600"],
});

export const metadata: Metadata = {
  title: "discover. — musique libre, artistes non exposés",
  description:
    "Un site de découverte qui ne diffuse que des artistes peu connus ou jamais mis en avant. Musique sous licence libre.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims.sub);

  return (
    <html lang="fr" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full">
        <SurfaceFlood />
        <Preloader />
        <Nav isAuthenticated={isAuthenticated} />
        <MenuPanel isAuthenticated={isAuthenticated} />
        {children}
        <AudioEngine />
        <PlayerBar />
      </body>
    </html>
  );
}
