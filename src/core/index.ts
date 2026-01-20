export { RoleManager, roleManager } from './role-manager.js';
export { FavoriteManager, favoriteManager, type FavoriteLevel } from './favorite-manager.js';
export { SourceManager, sourceManager } from './source-manager.js';
export { IndexManager, indexManager, getIndexPath, type IndexSearchResult } from './index-manager.js';
export { 
  SyncEngine, 
  syncEngine, 
  type UpdateCheckResult, 
  type SyncResult,
  type ParsedPromptContent,
} from './sync/sync-engine.js';
export * from './sync/github.js';
export * from './sync/indexing.js';
