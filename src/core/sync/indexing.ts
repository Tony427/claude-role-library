import type { SourceEntry } from '../schemas/sources.js';
import type { SourceIndex, IndexedRole } from '../schemas/source-index.js';
import { sourceManager } from '../source-manager.js';
import { indexManager } from '../index-manager.js';
import {
  parseGitHubUrl,
  listGitHubDirectory,
  fetchGitHubRawContent,
  toRawGitHubUrl,
} from './github.js';
import { parseWithBestParser } from './parsers.js';

/**
 * Progress callback for indexing operations
 */
export type IndexProgressCallback = (progress: IndexProgress) => void;

/**
 * Progress information during indexing
 */
export interface IndexProgress {
  phase: 'listing' | 'fetching' | 'complete' | 'error';
  sourceId: string;
  sourceName: string;
  current: number;
  total: number;
  currentFile?: string;
  message: string;
}

/**
 * Result of indexing a source
 */
export interface IndexResult {
  success: boolean;
  sourceId: string;
  sourceName: string;
  totalIndexed: number;
  newCount: number;
  message: string;
  error?: string;
}

/**
 * File info from listing
 */
interface SourceFile {
  name: string;
  path: string;
  download_url: string | null;
}

/**
 * Build index for a single source
 */
export async function buildSourceIndex(
  sourceId: string,
  onProgress?: IndexProgressCallback
): Promise<IndexResult> {
  const source = await sourceManager.get(sourceId);
  
  if (!source) {
    return {
      success: false,
      sourceId,
      sourceName: sourceId,
      totalIndexed: 0,
      newCount: 0,
      message: `Source "${sourceId}" not found`,
      error: `Source "${sourceId}" not found`,
    };
  }

  if (source.type !== 'github') {
    return {
      success: false,
      sourceId,
      sourceName: source.name,
      totalIndexed: 0,
      newCount: 0,
      message: 'Only GitHub sources are supported for indexing',
      error: 'Only GitHub sources are supported for indexing',
    };
  }

  // Get existing index to calculate new count
  const existingIndex = await indexManager.getSourceIndex(sourceId);
  const existingCount = existingIndex?.total_count ?? 0;

  try {
    // Phase 1: List files
    onProgress?.({
      phase: 'listing',
      sourceId,
      sourceName: source.name,
      current: 0,
      total: 0,
      message: `Fetching file list from ${source.name}...`,
    });

    const files = await listSourceFiles(source);
    const total = files.length;

    if (total === 0) {
      return {
        success: true,
        sourceId,
        sourceName: source.name,
        totalIndexed: 0,
        newCount: 0,
        message: 'No prompt files found in source',
      };
    }

    onProgress?.({
      phase: 'fetching',
      sourceId,
      sourceName: source.name,
      current: 0,
      total,
      message: `Found ${total} prompts. Fetching details (this may take 1-2 minutes)...`,
    });

    // Phase 2: Fetch and parse each file
    const roles: IndexedRole[] = [];
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      onProgress?.({
        phase: 'fetching',
        sourceId,
        sourceName: source.name,
        current: i + 1,
        total,
        currentFile: file.name,
        message: `Progress ${i + 1}/${total}: ${file.name}`,
      });

      try {
        const indexedRole = await fetchAndParseFile(file, source);
        if (indexedRole) {
          roles.push(indexedRole);
        }
      } catch (error) {
        // Log but continue with other files
        console.error(`Failed to index ${file.name}:`, error);
      }
    }

    // Save the index
    const sourceIndex: SourceIndex = {
      source_id: sourceId,
      source_name: source.name,
      source_url: source.url,
      indexed_at: new Date().toISOString(),
      total_count: roles.length,
      roles,
    };

    await indexManager.setSourceIndex(sourceId, sourceIndex);

    const newCount = roles.length - existingCount;

    onProgress?.({
      phase: 'complete',
      sourceId,
      sourceName: source.name,
      current: total,
      total,
      message: `Indexed ${roles.length} roles${newCount > 0 ? ` (${newCount} new)` : ''}`,
    });

    return {
      success: true,
      sourceId,
      sourceName: source.name,
      totalIndexed: roles.length,
      newCount: Math.max(0, newCount),
      message: `Successfully indexed ${roles.length} roles from ${source.name}`,
    };

  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    
    onProgress?.({
      phase: 'error',
      sourceId,
      sourceName: source.name,
      current: 0,
      total: 0,
      message: `Error: ${errorMessage}`,
    });

    return {
      success: false,
      sourceId,
      sourceName: source.name,
      totalIndexed: 0,
      newCount: 0,
      message: `Failed to index ${source.name}`,
      error: errorMessage,
    };
  }
}

/**
 * Build index for all enabled sources
 */
export async function buildAllSourceIndexes(
  onProgress?: IndexProgressCallback
): Promise<IndexResult[]> {
  const sources = await sourceManager.getEnabled();
  const results: IndexResult[] = [];

  for (const source of sources) {
    const result = await buildSourceIndex(source.id, onProgress);
    results.push(result);
  }

  return results;
}

/**
 * List files in a source
 */
async function listSourceFiles(source: SourceEntry): Promise<SourceFile[]> {
  const parsed = parseGitHubUrl(source.url);
  if (!parsed) {
    throw new Error('Invalid GitHub URL');
  }

  const options = source.options as { branch?: string; path?: string } | undefined;
  
  const files = await listGitHubDirectory(
    parsed.owner,
    parsed.repo,
    options?.path ?? parsed.path,
    { branch: options?.branch ?? parsed.branch }
  );

  // Filter to only include markdown and yaml files
  return files.filter(f => 
    f.type === 'file' && 
    (f.name.endsWith('.md') || f.name.endsWith('.yaml') || f.name.endsWith('.yml'))
  );
}

/**
 * Fetch and parse a single file to create an IndexedRole
 */
async function fetchAndParseFile(
  file: SourceFile,
  source: SourceEntry
): Promise<IndexedRole | null> {
  if (!file.download_url) {
    return null;
  }

  try {
    // Fetch content
    const content = await fetchGitHubRawContent(file.download_url);
    
    // Parse content
    const parseResult = parseWithBestParser(file.download_url, content);
    
    if (!parseResult.success || !parseResult.content) {
      // Fallback: use file name as name
      return {
        file_name: file.name,
        name: file.name.replace(/\.(md|yaml|yml)$/, '').replace(/[-_]/g, ' '),
        url: file.download_url,
        tags: [],
      };
    }

    return {
      file_name: file.name,
      name: parseResult.content.name,
      description: parseResult.content.description,
      tags: parseResult.content.tags ?? [],
      category: parseResult.content.category,
      url: file.download_url,
    };
  } catch (error) {
    // Return minimal info on error
    return {
      file_name: file.name,
      name: file.name.replace(/\.(md|yaml|yml)$/, '').replace(/[-_]/g, ' '),
      url: file.download_url ?? `https://github.com/${source.url}/${file.path}`,
      tags: [],
    };
  }
}

/**
 * Export listSourceFiles for use by SyncEngine
 */
export { listSourceFiles as listSourceFilesForSource };
