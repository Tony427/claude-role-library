import { z } from 'zod';
import { SourceTypeSchema } from './role.js';

/**
 * Schema version for migration support
 */
export const CURRENT_SOURCES_VERSION = '1.0';

/**
 * Source options schema (type-specific options)
 */
export const SourceOptionsSchema = z.object({
  branch: z.string().optional(),
  path: z.string().optional(),
}).passthrough(); // Allow additional options

export type SourceOptions = z.infer<typeof SourceOptionsSchema>;

/**
 * Single source entry schema
 */
export const SourceEntrySchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'ID must be kebab-case'),
  name: z.string().min(1, 'Name is required'),
  type: SourceTypeSchema,
  url: z.string().url(),
  enabled: z.boolean().default(true),
  added_at: z.string().datetime().optional(),
  options: SourceOptionsSchema.optional(),
});

export type SourceEntry = z.infer<typeof SourceEntrySchema>;

/**
 * Sources list schema
 */
export const SourcesSchema = z.object({
  schema_version: z.string().default(CURRENT_SOURCES_VERSION),
  sources: z.array(SourceEntrySchema).default([]),
});

export type Sources = z.infer<typeof SourcesSchema>;

/**
 * Default sources
 */
export const DEFAULT_SOURCES: Sources = {
  schema_version: CURRENT_SOURCES_VERSION,
  sources: [],
};

/**
 * Input schema for adding a new source
 */
export const AddSourceInputSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: SourceTypeSchema,
  url: z.string().url(),
  options: SourceOptionsSchema.optional(),
});

export type AddSourceInput = z.infer<typeof AddSourceInputSchema>;

/**
 * Validate a sources object
 */
export function validateSources(data: unknown): Sources {
  return SourcesSchema.parse(data);
}

/**
 * Safe validate (returns result object instead of throwing)
 */
export function safeValidateSources(data: unknown): z.SafeParseReturnType<unknown, Sources> {
  return SourcesSchema.safeParse(data);
}

/**
 * Validate a single source entry
 */
export function validateSourceEntry(data: unknown): SourceEntry {
  return SourceEntrySchema.parse(data);
}
