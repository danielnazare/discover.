import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";
import { AudioEngine } from "@/components/player/AudioEngine";
import { PlayerBar } from "@/components/player/PlayerBar";
import { SurfaceFlood } from "@/components/SurfaceFlood";
import { Nav } from "@/components/Nav";
import { MenuPanel } from "@/components/MenuPanel";
import { Preloader } from "@/components/Preloader";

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full">
        <SurfaceFlood />
        <Preloader />
        <Nav />
        <MenuPanel />
        {children}
        <AudioEngine />
        <PlayerBar />
      </body>
    </html>
  );
}
