import type { Role, CreateRoleInput } from '../schemas/role.js';
import type { SourceEntry } from '../schemas/sources.js';
import { roleManager } from '../role-manager.js';
import { sourceManager } from '../source-manager.js';
import {
  toRawGitHubUrl,
  parseGitHubUrl,
  fetchGitHubRawContent,
  listGitHubDirectory,
} from './github.js';
import { calculateHashWithPrefix } from '../../utils/id.js';
import { parseYaml } from '../../utils/yaml.js';
import { parseWithBestParser } from './parsers.js';
import { 
  smartParseContent, 
  generateTransformPrompt, 
  generateTransformDiff,
  analyzePromptStructure,
} from './transformer.js';

/**
 * Result of checking for updates
 */
export interface UpdateCheckResult {
  roleId: string;
  roleName: string;
  sourceUrl: string;
  hasUpdate: boolean;
  currentHash?: string;
  newHash?: string;
  error?: string;
}

/**
 * Result of syncing a role
 */
export interface SyncResult {
  roleId: string;
  success: boolean;
  action: 'created' | 'updated' | 'skipped' | 'error';
  message: string;
  oldHash?: string;
  newHash?: string;
}

/**
 * Parsed prompt content from various formats
 */
export interface ParsedPromptContent {
  name?: string;
  description?: string;
  tags?: string[];
  category?: string;
  role: string;
  context?: string;
  constraints?: string[];
  output_format?: string;
}

/**
 * SyncEngine handles syncing roles from external sources
 */
export class SyncEngine {
  /**
   * Check if a role has updates available
   */
  async checkUpdate(roleId: string): Promise<UpdateCheckResult> {
    const role = await roleManager.get(roleId);
    
    if (!role) {
      return {
        roleId,
        roleName: roleId,
        sourceUrl: '',
        hasUpdate: false,
        error: 'Role not found',
      };
    }

    if (!role.source?.url || role.source.type === 'manual') {
      return {
        roleId,
        roleName: role.metadata.name,
        sourceUrl: role.source?.url ?? '',
        hasUpdate: false,
        error: 'Role has no syncable source',
      };
    }

    try {
      const content = await this.fetchSourceContent(role.source);
      const newHash = calculateHashWithPrefix(content);
      const currentHash = role.source.source_hash;

      return {
        roleId,
        roleName: role.metadata.name,
        sourceUrl: role.source.url,
        hasUpdate: currentHash !== newHash,
        currentHash,
        newHash,
      };
    } catch (error) {
      return {
        roleId,
        roleName: role.metadata.name,
        sourceUrl: role.source.url,
        hasUpdate: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Check all roles for updates
   */
  async checkAllUpdates(): Promise<UpdateCheckResult[]> {
    const roles = await roleManager.getAll();
    const results: UpdateCheckResult[] = [];

    for (const role of roles) {
      if (role.source?.url && role.source.type !== 'manual') {
        const result = await this.checkUpdate(role.metadata.id);
        results.push(result);
      }
    }

    return results;
  }

  /**
   * Sync a role from its source
   * Returns the updated role and diff information
   */
  async syncRole(roleId: string): Promise<SyncResult> {
    const role = await roleManager.get(roleId);

    if (!role) {
      return {
        roleId,
        success: false,
        action: 'error',
        message: 'Role not found',
      };
    }

    if (!role.source?.url || role.source.type === 'manual') {
      return {
        roleId,
        success: false,
        action: 'skipped',
        message: 'Role has no syncable source',
      };
    }

    try {
      const content = await this.fetchSourceContent(role.source);
      const newHash = calculateHashWithPrefix(content);

      // Check if actually changed
      if (role.source.source_hash === newHash) {
        return {
          roleId,
          success: true,
          action: 'skipped',
          message: 'No changes detected',
          oldHash: role.source.source_hash,
          newHash,
        };
      }

      // Parse the new content
      const parsed = await this.parseContent(content, role.source.type);

      // Update the role
      await roleManager.update(roleId, {
        name: parsed.name ?? role.metadata.name,
        description: parsed.description ?? role.metadata.description,
        tags: parsed.tags ?? role.metadata.tags,
        category: parsed.category ?? role.metadata.category,
        prompt: {
          role: parsed.role,
          context: parsed.context,
          constraints: parsed.constraints,
          output_format: parsed.output_format,
        },
        source: {
          ...role.source,
          source_hash: newHash,
          synced_at: new Date().toISOString(),
        },
      });

      return {
        roleId,
        success: true,
        action: 'updated',
        message: 'Role updated successfully',
        oldHash: role.source.source_hash,
        newHash,
      };
    } catch (error) {
      return {
        roleId,
        success: false,
        action: 'error',
        message: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Import a role from a URL
   */
  async importFromUrl(
    url: string,
    options?: {
      name?: string;
      category?: string;
      tags?: string[];
    }
  ): Promise<SyncResult> {
    try {
      // Determine source type
      const sourceType = this.detectSourceType(url);
      
      if (!sourceType) {
        return {
          roleId: '',
          success: false,
          action: 'error',
          message: 'Unsupported URL format',
        };
      }

      // Fetch content
      const content = await this.fetchFromUrl(url, sourceType);
      const hash = calculateHashWithPrefix(content);

      // Parse content
      const parsed = await this.parseContent(content, sourceType);

      // Create the role
      const role = await roleManager.create({
        name: options?.name ?? parsed.name ?? 'Imported Role',
        description: parsed.description,
        original_name: parsed.name,
        tags: options?.tags ?? parsed.tags ?? [],
        category: options?.category ?? parsed.category,
        prompt: {
          role: parsed.role,
          context: parsed.context,
          constraints: parsed.constraints,
          output_format: parsed.output_format,
        },
        source: {
          type: sourceType,
          url,
          raw_url: sourceType === 'github' ? toRawGitHubUrl(url) ?? undefined : undefined,
          synced_at: new Date().toISOString(),
          source_hash: hash,
        },
      });

      return {
        roleId: role.metadata.id,
        success: true,
        action: 'created',
        message: `Imported role "${role.metadata.name}"`,
        newHash: hash,
      };
    } catch (error) {
      return {
        roleId: '',
        success: false,
        action: 'error',
        message: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Import roles from a source (repository)
   */
  async importFromSource(
    sourceId: string,
    options?: {
      limit?: number;
      filter?: (fileName: string) => boolean;
    }
  ): Promise<SyncResult[]> {
    const source = await sourceManager.get(sourceId);

    if (!source) {
      return [{
        roleId: '',
        success: false,
        action: 'error',
        message: `Source "${sourceId}" not found`,
      }];
    }

    if (source.type !== 'github') {
      return [{
        roleId: '',
        success: false,
        action: 'error',
        message: 'Only GitHub sources are supported for bulk import',
      }];
    }

    const results: SyncResult[] = [];

    try {
      const files = await this.listSourceFiles(source);
      const filteredFiles = options?.filter 
        ? files.filter(f => options.filter!(f.name))
        : files;
      const limitedFiles = options?.limit 
        ? filteredFiles.slice(0, options.limit)
        : filteredFiles;

      for (const file of limitedFiles) {
        if (file.download_url) {
          const result = await this.importFromUrl(file.download_url, {
            category: source.name,
          });
          results.push(result);
        }
      }
    } catch (error) {
      results.push({
        roleId: '',
        success: false,
        action: 'error',
        message: error instanceof Error ? error.message : String(error),
      });
    }

    return results;
  }

  /**
   * Fetch content from a source
   */
  private async fetchSourceContent(source: NonNullable<Role['source']>): Promise<string> {
    const url = source.raw_url ?? source.url;
    
    if (!url) {
      throw new Error('No URL available for source');
    }

    return this.fetchFromUrl(url, source.type);
  }

  /**
   * Fetch content from a URL
   */
  private async fetchFromUrl(url: string, type: string): Promise<string> {
    if (type === 'github') {
      // Try to get raw URL
      const rawUrl = toRawGitHubUrl(url) ?? url;
      return fetchGitHubRawContent(rawUrl);
    }

    // Generic fetch for other types
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status}`);
    }
    return response.text();
  }

  /**
   * Detect source type from URL
   */
  private detectSourceType(url: string): 'github' | 'url' | null {
    try {
      const parsed = new URL(url);
      
      if (parsed.hostname === 'github.com' || parsed.hostname === 'raw.githubusercontent.com') {
        return 'github';
      }
      
      return 'url';
    } catch {
      return null;
    }
  }

  /**
   * List files in a source (for GitHub repositories)
   */
  private async listSourceFiles(source: SourceEntry): Promise<Array<{
    name: string;
    path: string;
    download_url: string | null;
  }>> {
    if (source.type !== 'github') {
      throw new Error('Only GitHub sources support file listing');
    }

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
   * Parse content into a structured prompt
   * Uses source-specific parsers and smart parsing
   */
  private async parseContent(
    content: string,
    sourceType: string,
    url?: string
  ): Promise<ParsedPromptContent> {
    // Try to parse as YAML first (our standard format)
    if (this.looksLikeYaml(content)) {
      return this.parseYamlContent(content);
    }

    // Use smart parser with source detection
    const parserResult = parseWithBestParser(url || '', content);
    
    if (parserResult.success && parserResult.content) {
      return parserResult.content;
    }

    // Fallback to smart content parsing
    const smartResult = smartParseContent(content);
    
    if (smartResult.success && smartResult.parsed) {
      return smartResult.parsed;
    }

    // Last resort: use content as-is
    return {
      role: content,
    };
  }

  /**
   * Check if content looks like YAML
   */
  private looksLikeYaml(content: string): boolean {
    const trimmed = content.trim();
    return (
      trimmed.startsWith('schema_version:') ||
      trimmed.startsWith('metadata:') ||
      trimmed.startsWith('prompt:') ||
      trimmed.startsWith('name:') ||
      trimmed.startsWith('role:')
    );
  }

  /**
   * Parse YAML content
   */
  private parseYamlContent(content: string): ParsedPromptContent {
    const data = parseYaml(content);

    // Handle our standard format
    if (data.prompt?.role) {
      return {
        name: data.metadata?.name ?? data.name,
        description: data.metadata?.description ?? data.description,
        tags: data.metadata?.tags ?? data.tags,
        category: data.metadata?.category ?? data.category,
        role: data.prompt.role,
        context: data.prompt.context,
        constraints: data.prompt.constraints,
        output_format: data.prompt.output_format,
      };
    }

    // Handle simpler format
    if (data.role) {
      return {
        name: data.name,
        description: data.description,
        tags: data.tags,
        category: data.category,
        role: data.role,
        context: data.context,
        constraints: data.constraints,
        output_format: data.output_format,
      };
    }

    throw new Error('Invalid YAML format: missing role definition');
  }

  /**
   * Parse Markdown content
   * Extracts the content as a role prompt
   */
  private parseMarkdownContent(content: string): ParsedPromptContent {
    const lines = content.split('\n');
    let name: string | undefined;
    let description: string | undefined;
    const tags: string[] = [];
    
    // Try to extract title from first heading
    for (const line of lines) {
      if (line.startsWith('# ')) {
        name = line.slice(2).trim();
        break;
      }
    }

    // Look for description in first paragraph after title
    let inDescription = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith('# ')) {
        inDescription = true;
        continue;
      }
      if (inDescription && line.trim() && !line.startsWith('#')) {
        description = line.trim();
        break;
      }
    }

    // Extract tags from content (look for keywords)
    const tagPatterns = [
      /tags?:\s*(.+)/i,
      /keywords?:\s*(.+)/i,
      /categories?:\s*(.+)/i,
    ];
    
    for (const line of lines) {
      for (const pattern of tagPatterns) {
        const match = line.match(pattern);
        if (match) {
          const extractedTags = match[1]
            .split(/[,;]/)
            .map(t => t.trim().toLowerCase())
            .filter(t => t.length > 0);
          tags.push(...extractedTags);
        }
      }
    }

    // The entire content becomes the role prompt
    return {
      name,
      description,
      tags: tags.length > 0 ? tags : undefined,
      role: content,
    };
  }
}

// Singleton instance
export const syncEngine = new SyncEngine();
