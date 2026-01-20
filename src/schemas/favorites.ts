import { z } from 'zod';

/**
 * Schema version for migration support
 */
export const CURRENT_FAVORITES_VERSION = '1.0';

/**
 * Favorites schema
 */
export const FavoritesSchema = z.object({
  schema_version: z.string().default(CURRENT_FAVORITES_VERSION),
  roles: z.array(z.string()).default([]),
  last_used: z.string().nullable().default(null),
});

export type Favorites = z.infer<typeof FavoritesSchema>;

/**
 * Default favorites
 */
export const DEFAULT_FAVORITES: Favorites = {
  schema_version: CURRENT_FAVORITES_VERSION,
  roles: [],
  last_used: null,
};

/**
 * Validate a favorites object
 */
export function validateFavorites(data: unknown): Favorites {
  return FavoritesSchema.parse(data);
}

/**
 * Safe validate (returns result object instead of throwing)
 */
export function safeValidateFavorites(data: unknown): z.SafeParseReturnType<unknown, Favorites> {
  return FavoritesSchema.safeParse(data);
}
