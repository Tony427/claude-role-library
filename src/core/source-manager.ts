import {
  SourcesSchema,
  SourceEntrySchema,
  DEFAULT_SOURCES,
  type Sources,
  type SourceEntry,
  type SourceType,
} from '../schemas/sources.js';
import { getSourcesPath, ensureConfigDirAsync, pathExistsAsync } from '../utils/paths.js';
import { readYamlAsync, writeYamlAsync, readYamlOrDefaultAsync } from '../utils/yaml.js';
import { generateRoleId } from '../utils/id.js';

/**
 * SourceManager handles CRUD operations for prompt sources
 */
export class SourceManager {
  private initialized = false;
  private sources: Sources | null = null;

  /**
   * Initialize and load sources
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    await ensureConfigDirAsync();
    await this.load();
    this.initialized = true;
  }

  /**
   * Load sources from file
   */
  async load(): Promise<Sources> {
    const sourcesPath = getSourcesPath();
    const data = await readYamlOrDefaultAsync(sourcesPath, DEFAULT_SOURCES);
    this.sources = SourcesSchema.parse(data);
    return this.sources;
  }

  /**
   * Save sources to file
   */
  async save(): Promise<void> {
    if (!this.sources) {
      throw new Error('Sources not loaded');
    }
    const sourcesPath = getSourcesPath();
    await writeYamlAsync(sourcesPath, this.sources);
  }

  /**
   * Get all sources
   */
  async getAll(): Promise<SourceEntry[]> {
    await this.init();
    return this.sources?.sources ?? [];
  }

  /**
   * Get enabled sources only
   */
  async getEnabled(): Promise<SourceEntry[]> {
    const all = await this.getAll();
    return all.filter((s) => s.enabled);
  }

  /**
   * Get a source by ID
   */
  async get(id: string): Promise<SourceEntry | null> {
    await this.init();
    return this.sources?.sources.find((s) => s.id === id) ?? null;
  }

  /**
   * Add a new source
   */
  async add(input: {
    name: string;
    type: SourceType;
    url: string;
    enabled?: boolean;
    options?: Record<string, unknown>;
  }): Promise<SourceEntry> {
    await this.init();

    // Generate ID from name
    const id = generateRoleId(input.name);

    // Check if source already exists
    if (await this.exists(id)) {
      throw new Error(`Source with ID "${id}" already exists`);
    }

    const entry: SourceEntry = {
      id,
      name: input.name,
      type: input.type,
      url: input.url,
      enabled: input.enabled ?? true,
      added_at: new Date().toISOString(),
      options: input.options,
    };

    // Validate
    const validatedEntry = SourceEntrySchema.parse(entry);

    // Add to sources
    this.sources!.sources.push(validatedEntry);
    await this.save();

    return validatedEntry;
  }

  /**
   * Update a source
   */
  async update(
    id: string,
    updates: Partial<Omit<SourceEntry, 'id' | 'added_at'>>
  ): Promise<SourceEntry> {
    await this.init();

    const index = this.sources!.sources.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Source with ID "${id}" not found`);
    }

    const existing = this.sources!.sources[index];
    const updated: SourceEntry = {
      ...existing,
      ...updates,
    };

    // Validate
    const validatedEntry = SourceEntrySchema.parse(updated);
    this.sources!.sources[index] = validatedEntry;
    await this.save();

    return validatedEntry;
  }

  /**
   * Remove a source
   */
  async remove(id: string): Promise<void> {
    await this.init();

    const index = this.sources!.sources.findIndex((s) => s.id === id);
    if (index === -1) {
      throw new Error(`Source with ID "${id}" not found`);
    }

    this.sources!.sources.splice(index, 1);
    await this.save();
  }

  /**
   * Check if a source exists
   */
  async exists(id: string): Promise<boolean> {
    await this.init();
    return this.sources!.sources.some((s) => s.id === id);
  }

  /**
   * Enable a source
   */
  async enable(id: string): Promise<void> {
    await this.update(id, { enabled: true });
  }

  /**
   * Disable a source
   */
  async disable(id: string): Promise<void> {
    await this.update(id, { enabled: false });
  }
}

// Singleton instance
export const sourceManager = new SourceManager();
