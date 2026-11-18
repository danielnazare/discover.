/**
 * Turns an artist name into a URL slug: lowercase, no diacritics, words
 * joined by single hyphens. Used once at sign-up to seed `artists.slug` —
 * collisions are handled by the caller (retry with a short suffix), not
 * here, since only the DB can say authoritatively whether a slug is free.
 */
export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
