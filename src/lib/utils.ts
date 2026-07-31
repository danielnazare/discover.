import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Seconds to `m:ss`. Guards against NaN from unloaded media. */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/**
 * Rough listener counts, phrased vaguely on purpose. Precision would invite
 * comparison between artists, which is exactly what this site is not for.
 */
export function formatListeners(count: number | null): string {
  if (count === null) return "inconnu";
  if (count < 100) return "moins de 100 auditeurs";
  if (count < 1_000) return "quelques centaines d'auditeurs";
  if (count < 5_000) return "quelques milliers d'auditeurs";
  return `${Math.round(count / 1000)}k auditeurs`;
}
