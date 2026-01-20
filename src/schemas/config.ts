import { z } from 'zod';

/**
 * Schema version for migration support
 */
export const CURRENT_CONFIG_VERSION = '1.0';

/**
 * Sync mode enum
 */
export const SyncModeSchema = z.enum(['manual', 'auto']);
export type SyncMode = z.infer<typeof SyncModeSchema>;

/**
 * Sync configuration schema
 */
export const SyncConfigSchema = z.object({
  mode: SyncModeSchema.default('manual'),
  check_interval: z.string().default('24h'),
});

export type SyncConfig = z.infer<typeof SyncConfigSchema>;

/**
 * Display configuration schema
 */
export const DisplayConfigSchema = z.object({
  default_limit: z.number().int().positive().default(20),
  show_source: z.boolean().default(true),
});

export type DisplayConfig = z.infer<typeof DisplayConfigSchema>;

/**
 * Paths configuration schema
 */
export const PathsConfigSchema = z.object({
  roles_dir: z.string().nullable().default(null),
  sources_file: z.string().nullable().default(null),
});

export type PathsConfig = z.infer<typeof PathsConfigSchema>;

/**
 * Index configuration schema
 */
export const IndexConfigSchema = z.object({
  remind_after_days: z.number().int().positive().default(30),
});

export type IndexConfig = z.infer<typeof IndexConfigSchema>;

/**
 * Complete Config schema
 */
export const ConfigSchema = z.object({
  schema_version: z.string().default(CURRENT_CONFIG_VERSION),
  sync: SyncConfigSchema.default({
    mode: 'manual',
    check_interval: '24h',
  }),
  display: DisplayConfigSchema.default({
    default_limit: 20,
    show_source: true,
  }),
  paths: PathsConfigSchema.default({
    roles_dir: null,
    sources_file: null,
  }),
  index: IndexConfigSchema.default({
    remind_after_days: 30,
  }),
});

export type Config = z.infer<typeof ConfigSchema>;

/**
 * Default configuration
 */
export const DEFAULT_CONFIG: Config = {
  schema_version: CURRENT_CONFIG_VERSION,
  sync: {
    mode: 'manual',
    check_interval: '24h',
  },
  display: {
    default_limit: 20,
    show_source: true,
  },
  paths: {
    roles_dir: null,
    sources_file: null,
  },
  index: {
    remind_after_days: 30,
  },
};

/**
 * Validate a config object
 */
export function validateConfig(data: unknown): Config {
  return ConfigSchema.parse(data);
}

/**
 * Safe validate (returns result object instead of throwing)
 */
export function safeValidateConfig(data: unknown): z.SafeParseReturnType<unknown, Config> {
  return ConfigSchema.safeParse(data);
}
