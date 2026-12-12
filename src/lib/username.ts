/** Mirrors the `profiles.username` check constraint in 0002_profiles_follows.sql. */
export const USERNAME_PATTERN = /^[a-z0-9_]{3,30}$/;

/** "Nina Okafor" → "nina_okafor": what the sign-up field accepts as typed. */
export function normalizeUsername(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}
