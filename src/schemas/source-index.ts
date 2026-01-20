import { z } from 'zod';

/**
 * Schema version for index file migration support
 */
export const CURRENT_INDEX_VERSION = '1.0';

/**
 * Indexed role entry schema
 */
export const IndexedRoleSchema = z.object({
  file_name: z.string().min(1),
  name: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().optional(),
  url: z.string().url(),
});

export type IndexedRole = z.infer<typeof IndexedRoleSchema>;

/**
 * Source index entry schema
 */
export const SourceIndexSchema = z.object({
  source_id: z.string().min(1),
  source_name: z.string().min(1),
  source_url: z.string().url(),
  indexed_at: z.string().datetime(),
  total_count: z.number().int().nonnegative(),
  roles: z.array(IndexedRoleSchema).default([]),
});

export type SourceIndex = z.infer<typeof SourceIndexSchema>;

/**
 * Complete index file schema
 */
export const IndexFileSchema = z.object({
  schema_version: z.string().default(CURRENT_INDEX_VERSION),
  sources: z.record(z.string(), SourceIndexSchema).default({}),
});

export type IndexFile = z.infer<typeof IndexFileSchema>;

/**
 * Default empty index
 */
export const DEFAULT_INDEX: IndexFile = {
  schema_version: CURRENT_INDEX_VERSION,
  sources: {},
};

/**
 * Validate an index file
 */
export function validateIndex(data: unknown): IndexFile {
  return IndexFileSchema.parse(data);
}

/**
 * Safe validate index (returns result object instead of throwing)
 */
export function safeValidateIndex(data: unknown): z.SafeParseReturnType<unknown, IndexFile> {
  return IndexFileSchema.safeParse(data);
}

/**
 * Validate a source index entry
 */
export function validateSourceIndex(data: unknown): SourceIndex {
  return SourceIndexSchema.parse(data);
}

/**
 * Validate an indexed role
 */
export function validateIndexedRole(data: unknown): IndexedRole {
  return IndexedRoleSchema.parse(data);
}

/**
 * Check if a source index is expired
 */
export function isIndexExpired(sourceIndex: SourceIndex, maxAgeDays: number): boolean {
  const indexedAt = new Date(sourceIndex.indexed_at);
  const now = new Date();
  const diffMs = now.getTime() - indexedAt.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays > maxAgeDays;
}

/**
 * Get the age of an index in days
 */
export function getIndexAgeDays(sourceIndex: SourceIndex): number {
  const indexedAt = new Date(sourceIndex.indexed_at);
  const now = new Date();
  const diffMs = now.getTime() - indexedAt.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}
