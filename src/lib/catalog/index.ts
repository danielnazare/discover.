import { localCatalog } from "@/lib/catalog/local";
import type { CatalogDriver } from "@/lib/catalog/driver";

/**
 * The single entry point to catalogue data.
 *
 * Components and pages import `catalog` and nothing else. When the Supabase
 * driver arrives, this is the only file that changes:
 *
 *   export const catalog: CatalogDriver =
 *     process.env.CATALOG_DRIVER === "supabase" ? supabaseCatalog : localCatalog;
 */
export const catalog: CatalogDriver = localCatalog;

export { DISCOVERY_LISTENER_CEILING, isUnderexposed } from "@/lib/catalog/driver";
export type { CatalogDriver } from "@/lib/catalog/driver";
