// Role schema
export {
  RoleSchema,
  RoleMetadataSchema,
  RoleSourceSchema,
  RolePromptSchema,
  ExampleSchema,
  SourceTypeSchema,
  CreateRoleInputSchema,
  validateRole,
  safeValidateRole,
  CURRENT_SCHEMA_VERSION,
  type Role,
  type RoleMetadata,
  type RoleSource,
  type RolePrompt,
  type Example,
  type SourceType,
  type CreateRoleInput,
} from './role.js';

// Config schema
export {
  ConfigSchema,
  SyncConfigSchema,
  SyncModeSchema,
  DisplayConfigSchema,
  PathsConfigSchema,
  validateConfig,
  safeValidateConfig,
  DEFAULT_CONFIG,
  CURRENT_CONFIG_VERSION,
  type Config,
  type SyncConfig,
  type SyncMode,
  type DisplayConfig,
  type PathsConfig,
} from './config.js';

// Favorites schema
export {
  FavoritesSchema,
  validateFavorites,
  safeValidateFavorites,
  DEFAULT_FAVORITES,
  CURRENT_FAVORITES_VERSION,
  type Favorites,
} from './favorites.js';

// Sources schema
export {
  SourcesSchema,
  SourceEntrySchema,
  SourceOptionsSchema,
  AddSourceInputSchema,
  validateSources,
  safeValidateSources,
  validateSourceEntry,
  DEFAULT_SOURCES,
  CURRENT_SOURCES_VERSION,
  type Sources,
  type SourceEntry,
  type SourceOptions,
  type AddSourceInput,
} from './sources.js';

// Source Index schema
export {
  IndexedRoleSchema,
  SourceIndexSchema,
  IndexFileSchema,
  validateIndex,
  safeValidateIndex,
  validateSourceIndex,
  validateIndexedRole,
  isIndexExpired,
  getIndexAgeDays,
  DEFAULT_INDEX,
  CURRENT_INDEX_VERSION,
  type IndexedRole,
  type SourceIndex,
  type IndexFile,
} from './source-index.js';
