import { z } from 'zod';

/**
 * Schema version for migration support
 */
export const CURRENT_SCHEMA_VERSION = '1.0';

/**
 * Source type enum
 */
export const SourceTypeSchema = z.enum(['manual', 'github', 'url', 'flowgpt', 'prompthero', 'other']);
export type SourceType = z.infer<typeof SourceTypeSchema>;

/**
 * Role metadata schema
 */
export const RoleMetadataSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, 'ID must be kebab-case'),
  name: z.string().min(1, 'Name is required'),
  original_name: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).default([]),
  category: z.string().optional(),
  created_at: z.string().datetime().optional(),
  updated_at: z.string().datetime().optional(),
});

export type RoleMetadata = z.infer<typeof RoleMetadataSchema>;

/**
 * Role source schema
 */
export const RoleSourceSchema = z.object({
  type: SourceTypeSchema,
  url: z.string().url().optional(),
  raw_url: z.string().url().optional(),
  synced_at: z.string().datetime().optional(),
  source_hash: z.string().optional(),
  source_version: z.string().optional(),
});

export type RoleSource = z.infer<typeof RoleSourceSchema>;

/**
 * Example conversation schema
 */
export const ExampleSchema = z.object({
  user: z.string(),
  assistant: z.string(),
});

export type Example = z.infer<typeof ExampleSchema>;

/**
 * Role prompt schema - Claude optimized structure
 */
export const RolePromptSchema = z.object({
  role: z.string().min(1, 'Role definition is required'),
  context: z.string().optional(),
  constraints: z.array(z.string()).optional(),
  output_format: z.string().optional(),
  examples: z.array(ExampleSchema).optional(),
});

export type RolePrompt = z.infer<typeof RolePromptSchema>;

/**
 * Complete Role schema
 */
export const RoleSchema = z.object({
  schema_version: z.string().default(CURRENT_SCHEMA_VERSION),
  metadata: RoleMetadataSchema,
  source: RoleSourceSchema.optional(),
  prompt: RolePromptSchema,
});

export type Role = z.infer<typeof RoleSchema>;

/**
 * Input schema for creating a new role (without auto-generated fields)
 */
export const CreateRoleInputSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  original_name: z.string().optional(),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  category: z.string().optional(),
  source: RoleSourceSchema.optional(),
  prompt: RolePromptSchema,
});

export type CreateRoleInput = z.infer<typeof CreateRoleInputSchema>;

/**
 * Validate a role object
 */
export function validateRole(data: unknown): Role {
  return RoleSchema.parse(data);
}

/**
 * Safe validate (returns result object instead of throwing)
 */
export function safeValidateRole(data: unknown): z.SafeParseReturnType<unknown, Role> {
  return RoleSchema.safeParse(data);
}
