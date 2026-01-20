import {
  IndexFileSchema,
  DEFAULT_INDEX,
  isIndexExpired,
  getIndexAgeDays,
  type IndexFile,
  type SourceIndex,
  type IndexedRole,
} from '../schemas/source-index.js';
import { DEFAULT_CONFIG } from '../schemas/config.js';
import { getConfigDir, ensureConfigDirAsync, pathExistsAsync } from '../utils/paths.js';
import { readYamlAsync, writeYamlAsync, readYamlOrDefaultAsync } from '../utils/yaml.js';
import * as path from 'path';

/**
 * Get the path to the index file
 */
export function getIndexPath(): string {
  return path.join(getConfigDir(), 'index.yaml');
}

/**
 * Search result from index
 */
export interface IndexSearchResult {
  role: IndexedRole;
  sourceId: string;
  sourceName: string;
  isImported: boolean;
}

/**
 * IndexManager handles source index operations
 */
export class IndexManager {
  private initialized = false;
  private indexFile: IndexFile | null = null;
  
  // Track which sources have been asked about updating in this session
  private sessionAskedSources: Set<string> = new Set();

  /**
   * Initialize and load index
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    await ensureConfigDirAsync();
    await this.load();
    this.initialized = true;
  }

  /**
   * Load index from file
   */
  async load(): Promise<IndexFile> {
    const indexPath = getIndexPath();
    const data = await readYamlOrDefaultAsync(indexPath, DEFAULT_INDEX);
    this.indexFile = IndexFileSchema.parse(data);
    return this.indexFile;
  }

  /**
   * Save index to file
   */
  async save(): Promise<void> {
    if (!this.indexFile) {
      throw new Error('Index not loaded');
    }
    const indexPath = getIndexPath();
    await writeYamlAsync(indexPath, this.indexFile);
  }

  /**
   * Get the index file
   */
  async getIndex(): Promise<IndexFile> {
    await this.init();
    return this.indexFile!;
  }

  /**
   * Get a specific source's index
   */
  async getSourceIndex(sourceId: string): Promise<SourceIndex | null> {
    await this.init();
    return this.indexFile!.sources[sourceId] ?? null;
  }

  /**
   * Set a source's index
   */
  async setSourceIndex(sourceId: string, sourceIndex: SourceIndex): Promise<void> {
    await this.init();
    this.indexFile!.sources[sourceId] = sourceIndex;
    await this.save();
  }

  /**
   * Remove a source's index
   */
  async removeSourceIndex(sourceId: string): Promise<void> {
    await this.init();
    delete this.indexFile!.sources[sourceId];
    await this.save();
  }

  /**
   * Check if a source's index is expired
   */
  async isSourceExpired(sourceId: string, maxAgeDays?: number): Promise<boolean> {
    await this.init();
    const sourceIndex = this.indexFile!.sources[sourceId];
    if (!sourceIndex) {
      return true; // No index = expired
    }
    const days = maxAgeDays ?? DEFAULT_CONFIG.index.remind_after_days;
    return isIndexExpired(sourceIndex, days);
  }

  /**
   * Get the age of a source's index in days
   */
  async getSourceAgeDays(sourceId: string): Promise<number | null> {
    await this.init();
    const sourceIndex = this.indexFile!.sources[sourceId];
    if (!sourceIndex) {
      return null;
    }
    return getIndexAgeDays(sourceIndex);
  }

  /**
   * Check if we've already asked about this source in this session
   */
  hasAskedInSession(sourceId: string): boolean {
    return this.sessionAskedSources.has(sourceId);
  }

  /**
   * Mark that we've asked about this source in this session
   */
  markAskedInSession(sourceId: string): void {
    this.sessionAskedSources.add(sourceId);
  }

  /**
   * Reset session state (for testing)
   */
  resetSessionState(): void {
    this.sessionAskedSources.clear();
  }

  /**
   * Get all expired sources that haven't been asked about yet
   */
  async getExpiredSourcesToAsk(maxAgeDays?: number): Promise<string[]> {
    await this.init();
    const expired: string[] = [];
    
    for (const [sourceId, sourceIndex] of Object.entries(this.indexFile!.sources)) {
      if (this.hasAskedInSession(sourceId)) {
        continue;
      }
      const days = maxAgeDays ?? DEFAULT_CONFIG.index.remind_after_days;
      if (isIndexExpired(sourceIndex, days)) {
        expired.push(sourceId);
      }
    }
    
    return expired;
  }

  /**
   * Search across all indexed sources
   */
  async search(
    query: string,
    importedRoleIds: Set<string>
  ): Promise<IndexSearchResult[]> {
    await this.init();
    const results: IndexSearchResult[] = [];
    const lowerQuery = query.toLowerCase();

    for (const [sourceId, sourceIndex] of Object.entries(this.indexFile!.sources)) {
      for (const role of sourceIndex.roles) {
        // Check if matches query
        const nameMatch = role.name?.toLowerCase().includes(lowerQuery);
        const descMatch = role.description?.toLowerCase().includes(lowerQuery);
        const tagMatch = role.tags.some(t => t.toLowerCase().includes(lowerQuery));
        const fileMatch = role.file_name.toLowerCase().includes(lowerQuery);
        const categoryMatch = role.category?.toLowerCase().includes(lowerQuery);

        if (nameMatch || descMatch || tagMatch || fileMatch || categoryMatch) {
          // Generate a pseudo-ID from file name for checking import status
          const pseudoId = role.file_name
            .replace(/\.(md|yaml|yml)$/, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

          results.push({
            role,
            sourceId,
            sourceName: sourceIndex.source_name,
            isImported: importedRoleIds.has(pseudoId),
          });
        }
      }
    }

    return results;
  }

  /**
   * Get all indexed roles from a specific source
   */
  async getRolesFromSource(sourceId: string): Promise<IndexedRole[]> {
    await this.init();
    const sourceIndex = this.indexFile!.sources[sourceId];
    return sourceIndex?.roles ?? [];
  }

  /**
   * Get total count of indexed roles across all sources
   */
  async getTotalIndexedCount(): Promise<number> {
    await this.init();
    let count = 0;
    for (const sourceIndex of Object.values(this.indexFile!.sources)) {
      count += sourceIndex.total_count;
    }
    return count;
  }

  /**
   * Get list of all indexed source IDs
   */
  async getIndexedSourceIds(): Promise<string[]> {
    await this.init();
    return Object.keys(this.indexFile!.sources);
  }
}

// Singleton instance
export const indexManager = new IndexManager();
