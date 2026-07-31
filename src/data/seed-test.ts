/**
 * BULK TEST FIXTURES — DELETE BEFORE LAUNCH.
 *
 * Thirty invented artists whose only job is to give the home gallery enough
 * cards to scroll horizontally, and enough distinct surface colours to see the
 * flood change from one artist to the next.
 *
 * Everything here is fabricated. Portraits are re-crops of the six mock photos
 * from the Figma file (real people, unrelated to these names) and the audio is
 * the same handful of placeholder tones on repeat. The whole file can be removed
 * by dropping it from `src/lib/catalog/local.ts`.
 */

import { surfaceFor } from "@/data/surface-colors";
import type { Artist, LicenseCode, Track } from "@/lib/types";

type Row = {
  name: string;
  tagline: string;
  location: string | null;
  categorySlug: string;
  listeners: number;
  trackTitle: string;
  license: LicenseCode;
};

const ROWS: Row[] = [
  {
    name: "Vaste Écho",
    tagline: "Nappes de synthé modulaire enregistrées en une prise",
    location: "Nantes, FR",
    categorySlug: "instrumental",
    listeners: 210,
    trackTitle: "Première crue",
    license: "cc-by",
  },
  {
    name: "Lila Fournier",
    tagline: "Voix nue et Rhodes désaccordé",
    location: "Lyon, FR",
    categorySlug: "feminin",
    listeners: 95,
    trackTitle: "Comme on respire",
    license: "cc-by-nc",
  },
  {
    name: "Brouillard Sec",
    tagline: "Krautrock lent, deux accords",
    location: "Strasbourg, FR",
    categorySlug: "artists",
    listeners: 1420,
    trackTitle: "Autoroute A35",
    license: "cc-by-sa",
  },
  {
    name: "Nour Behrami",
    tagline: "Oud passé au delay à bande",
    location: "Marseille, FR",
    categorySlug: "artists",
    listeners: 480,
    trackTitle: "Retour de Chiraz",
    license: "cc-by",
  },
  {
    name: "Solène Varda",
    tagline: "Chœurs superposés, aucun instrument",
    location: "Genève, CH",
    categorySlug: "feminin",
    listeners: 64,
    trackTitle: "Douze fois la même",
    license: "cc0",
  },
  {
    name: "Ciment Frais",
    tagline: "Post-hardcore joué trop lentement",
    location: "Lille, FR",
    categorySlug: "artists",
    listeners: 2300,
    trackTitle: "Chantier abandonné",
    license: "cc-by-nc",
  },
  {
    name: "Théo Vasseur",
    tagline: "Guitare préparée, vis et trombones",
    location: "Rennes, FR",
    categorySlug: "instrumental",
    listeners: 130,
    trackTitle: "Objets trouvés",
    license: "cc-by",
  },
  {
    name: "Halogène",
    tagline: "Techno domestique faite sur un seul sampleur",
    location: "Bruxelles, BE",
    categorySlug: "nuit",
    listeners: 3100,
    trackTitle: "Pièce sans fenêtre",
    license: "cc-by-sa",
  },
  {
    name: "Marta Ibáñez",
    tagline: "Copla déconstruite",
    location: "Séville, ES",
    categorySlug: "feminin",
    listeners: 270,
    trackTitle: "Ni contigo",
    license: "cc-by-nc-sa",
  },
  {
    name: "Le Dernier Wagon",
    tagline: "Chanson ferroviaire",
    location: "Amiens, FR",
    categorySlug: "artists",
    listeners: 41,
    trackTitle: "Terminus Longueau",
    license: "cc-by",
  },
  {
    name: "Ø-Kanal",
    tagline: "Ambient de ferry",
    location: "Aarhus, DK",
    categorySlug: "nuit",
    listeners: 620,
    trackTitle: "Traversée de nuit",
    license: "cc0",
  },
  {
    name: "Pierrick Auffret",
    tagline: "Biniou et boîte à rythmes",
    location: "Quimper, FR",
    categorySlug: "instrumental",
    listeners: 88,
    trackTitle: "Gavotte cassée",
    license: "cc-by",
  },
  {
    name: "Nawel S.",
    tagline: "Rap murmuré sur piano droit",
    location: "Saint-Denis, FR",
    categorySlug: "feminin",
    listeners: 1750,
    trackTitle: "À voix basse",
    license: "cc-by-nc",
  },
  {
    name: "Bloc Est",
    tagline: "Drone de radiateur",
    location: "Mulhouse, FR",
    categorySlug: "nuit",
    listeners: 22,
    trackTitle: "Chauffage collectif",
    license: "cc0",
  },
  {
    name: "Ivo Petrenko",
    tagline: "Bandura et field recordings",
    location: "Lviv, UA",
    categorySlug: "artists",
    listeners: 340,
    trackTitle: "Cour intérieure",
    license: "cc-by-sa",
  },
  {
    name: "Les Ondes Fixes",
    tagline: "Surf instrumental sans batterie",
    location: "Biarritz, FR",
    categorySlug: "instrumental",
    listeners: 510,
    trackTitle: "Marée basse",
    license: "cc-by",
  },
  {
    name: "Camille Roux",
    tagline: "Folk à trois doigts",
    location: "Grenoble, FR",
    categorySlug: "feminin",
    listeners: 160,
    trackTitle: "Sur le pas",
    license: "cc-by-nc",
  },
  {
    name: "Sous-Sol 3",
    tagline: "Jungle jouée à la main",
    location: "Toulouse, FR",
    categorySlug: "nuit",
    listeners: 2900,
    trackTitle: "Palier 3",
    license: "cc-by-sa",
  },
  {
    name: "Anaïs Delcroix",
    tagline: "Harpe et bande magnétique",
    location: "Tournai, BE",
    categorySlug: "feminin",
    listeners: 73,
    trackTitle: "Fil tendu",
    license: "cc0",
  },
  {
    name: "Régime Sec",
    tagline: "No-wave en français",
    location: "Le Havre, FR",
    categorySlug: "artists",
    listeners: 1180,
    trackTitle: "Rien à déclarer",
    license: "cc-by-nc",
  },
  {
    name: "Youssef Amrani",
    tagline: "Gnawa minimal",
    location: "Casablanca, MA",
    categorySlug: "artists",
    listeners: 890,
    trackTitle: "Trois cordes",
    license: "cc-by",
  },
  {
    name: "Verre Cassé",
    tagline: "Shoegaze enregistré sur téléphone",
    location: "Metz, FR",
    categorySlug: "artists",
    listeners: 57,
    trackTitle: "Vitre arrière",
    license: "cc-by-nc-sa",
  },
  {
    name: "Elin Håkansson",
    tagline: "Piano préparé, une seule note",
    location: "Malmö, SE",
    categorySlug: "feminin",
    listeners: 34,
    trackTitle: "Samma ton",
    license: "cc0",
  },
  {
    name: "Trafic Nord",
    tagline: "Dub industriel",
    location: "Roubaix, FR",
    categorySlug: "nuit",
    listeners: 1330,
    trackTitle: "Périphérique",
    license: "cc-by-sa",
  },
  {
    name: "Basile Nguema",
    tagline: "Likembé et synthé analogique",
    location: "Libreville, GA",
    categorySlug: "instrumental",
    listeners: 420,
    trackTitle: "Saison sèche",
    license: "cc-by",
  },
  {
    name: "La Poste Restante",
    tagline: "Chanson épistolaire",
    location: "Bordeaux, FR",
    categorySlug: "artists",
    listeners: 119,
    trackTitle: "Lettre non remise",
    license: "cc-by-nc",
  },
  {
    name: "Kō Yamashita",
    tagline: "Kotos empilés",
    location: "Kanazawa, JP",
    categorySlug: "instrumental",
    listeners: 680,
    trackTitle: "Neige tardive",
    license: "cc0",
  },
  {
    name: "Sœur Machine",
    tagline: "Cold wave, boîte à rythmes 1983",
    location: "Charleroi, BE",
    categorySlug: "nuit",
    listeners: 2050,
    trackTitle: "Usine froide",
    license: "cc-by-sa",
  },
  {
    name: "Inès Belkacem",
    tagline: "Chant a cappella multipiste",
    location: "Alger, DZ",
    categorySlug: "feminin",
    listeners: 148,
    trackTitle: "Sept voix",
    license: "cc-by",
  },
  {
    name: "Terrain Vague",
    tagline: "Musique concrète de banlieue",
    location: "Créteil, FR",
    categorySlug: "instrumental",
    listeners: 29,
    trackTitle: "Friche",
    license: "cc-by-nc-sa",
  },
];

/** Placeholder tones, cycled. */
const AUDIO_COUNT = 6;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const BASE = {
  source: "curated" as const,
  ownerId: null,
  status: "published" as const,
};

/**
 * Portrait numbering is strided rather than sequential.
 *
 * The 30 crops are laid out variant-major (01-05 are the five colour source photos
 * at one crop, 06-10 the same five at the next, and so on). Walking them in order
 * puts crops of the *same* photo next to each other in the row, which reads as a
 * bug. A stride of 7 is coprime with 30 and lands on a different source each step,
 * so no two neighbours share a face.
 */
function portraitNumber(i: number): string {
  return String(((i * 7) % 30) + 1).padStart(2, "0");
}

/** Newest first, one day apart, so the gallery's sort is stable and readable. */
const ADDED_BASE = Date.UTC(2026, 6, 29);
const DAY_MS = 86_400_000;

export const TEST_ARTISTS: Artist[] = ROWS.map((row, i) => {
  const n = String(i + 1).padStart(2, "0");
  const portrait = portraitNumber(i);
  return {
    ...BASE,
    bio: null,
    links: [],
    id: `art_test_${n}`,
    slug: slugify(row.name),
    name: row.name,
    tagline: row.tagline,
    location: row.location,
    tags: [row.categorySlug],
    imageUrl: `/artists/test-${portrait}.jpg`,
    bannerUrl: `/artists/test-${portrait}-banner.jpg`,
    surface: surfaceFor(`/artists/test-${portrait}.jpg`),
    categorySlug: row.categorySlug,
    discovery: {
      listenersEstimate: row.listeners,
      spotlighted: false,
      addedAt: new Date(ADDED_BASE - i * DAY_MS).toISOString().slice(0, 10),
    },
    createdAt: "2026-07-30",
  };
});

export const TEST_TRACKS: Track[] = ROWS.map((row, i) => {
  const n = String(i + 1).padStart(2, "0");
  return {
    ...BASE,
    id: `trk_test_${n}`,
    slug: slugify(row.trackTitle),
    artistId: `art_test_${n}`,
    releaseId: null,
    title: row.trackTitle,
    durationSec: 24,
    audioUrl: `/audio/placeholder-${(i % AUDIO_COUNT) + 1}.mp3`,
    license: row.license,
    tags: [row.categorySlug],
    createdAt: "2026-07-30",
  };
});
