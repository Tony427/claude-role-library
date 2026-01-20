import { parse, stringify } from 'yaml';
import { 
  FavoritesSchema, 
  type Favorites,
  CURRENT_FAVORITES_VERSION 
} from '../schemas/favorites.js';
import { 
  getGlobalFavoritesPath, 
  getProjectFavoritesPath,
  pathExistsAsync,
  ensureDirAsync
} from '../utils/paths.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export type FavoriteLevel = 'global' | 'project';

/**
 * FavoriteManager handles favorite role management
 * Supports both global and project-level favorites
 */
export class FavoriteManager {
  private projectPath: string | null = null;

  /**
   * Set the current project path for project-level favorites
   */
  setProjectPath(projectPath: string | null): void {
    this.projectPath = projectPath;
  }

  /**
   * Get the current project path
   */
  getProjectPath(): string | null {
    return this.projectPath;
  }

  /**
   * Load favorites from a file
   */
  private async load(filePath: string): Promise<Favorites> {
    if (!(await pathExistsAsync(filePath))) {
      return {
        schema_version: CURRENT_FAVORITES_VERSION,
        roles: [],
        last_used: null,
      };
    }

    const content = await fs.readFile(filePath, 'utf-8');
    const data = parse(content);
    
    return FavoritesSchema.parse(data);
  }

  /**
   * Save favorites to a file
   */
  private async save(filePath: string, favorites: Favorites): Promise<void> {
    await ensureDirAsync(path.dirname(filePath));
    const content = stringify(favorites, { indent: 2 });
    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Get global favorites
   */
  async getGlobal(): Promise<Favorites> {
    return this.load(getGlobalFavoritesPath());
  }

  /**
   * Get project-level favorites
   */
  async getProject(): Promise<Favorites | null> {
    if (!this.projectPath) {
      return null;
    }
    
    const filePath = getProjectFavoritesPath(this.projectPath);
    if (!(await pathExistsAsync(filePath))) {
      return null;
    }
    
    return this.load(filePath);
  }

  /**
   * Get merged favorites list (project > global)
   * Project favorites come first, then global (deduplicated)
   */
  async getMerged(): Promise<string[]> {
    const globalFavs = await this.getGlobal();
    const projectFavs = await this.getProject();
    
    if (!projectFavs) {
      return globalFavs.roles;
    }
    
    // Project favorites first, then global (deduplicated)
    const merged = [...projectFavs.roles];
    for (const roleId of globalFavs.roles) {
      if (!merged.includes(roleId)) {
        merged.push(roleId);
      }
    }
    
    return merged;
  }

  /**
   * List favorites at a specific level
   */
  async list(level?: FavoriteLevel): Promise<string[]> {
    if (level === 'global') {
      const favs = await this.getGlobal();
      return favs.roles;
    }
    
    if (level === 'project') {
      const favs = await this.getProject();
      return favs?.roles ?? [];
    }
    
    // Default: return merged
    return this.getMerged();
  }

  /**
   * Add a role to favorites
   */
  async add(roleId: string, level: FavoriteLevel = 'global'): Promise<void> {
    const filePath = level === 'global' 
      ? getGlobalFavoritesPath()
      : this.projectPath 
        ? getProjectFavoritesPath(this.projectPath)
        : null;
    
    if (!filePath) {
      throw new Error('No project path set for project-level favorites');
    }
    
    const favorites = await this.load(filePath);
    
    // Don't add duplicates
    if (!favorites.roles.includes(roleId)) {
      favorites.roles.push(roleId);
      await this.save(filePath, favorites);
    }
  }

  /**
   * Remove a role from favorites
   */
  async remove(roleId: string, level: FavoriteLevel = 'global'): Promise<void> {
    const filePath = level === 'global' 
      ? getGlobalFavoritesPath()
      : this.projectPath 
        ? getProjectFavoritesPath(this.projectPath)
        : null;
    
    if (!filePath) {
      throw new Error('No project path set for project-level favorites');
    }
    
    const favorites = await this.load(filePath);
    favorites.roles = favorites.roles.filter((id) => id !== roleId);
    
    // Clear last_used if it was this role
    if (favorites.last_used === roleId) {
      favorites.last_used = null;
    }
    
    await this.save(filePath, favorites);
  }

  /**
   * Check if a role is in favorites
   */
  async isFavorite(roleId: string): Promise<boolean> {
    const merged = await this.getMerged();
    return merged.includes(roleId);
  }

  /**
   * Set the last used role
   */
  async setLastUsed(roleId: string, level: FavoriteLevel = 'global'): Promise<void> {
    const filePath = level === 'global' 
      ? getGlobalFavoritesPath()
      : this.projectPath 
        ? getProjectFavoritesPath(this.projectPath)
        : null;
    
    if (!filePath) {
      throw new Error('No project path set for project-level favorites');
    }
    
    const favorites = await this.load(filePath);
    favorites.last_used = roleId;
    await this.save(filePath, favorites);
  }

  /**
   * Get the last used role
   */
  async getLastUsed(): Promise<string | null> {
    // Check project-level first
    const projectFavs = await this.getProject();
    if (projectFavs?.last_used) {
      return projectFavs.last_used;
    }
    
    // Fall back to global
    const globalFavs = await this.getGlobal();
    return globalFavs.last_used;
  }

  /**
   * Reorder favorites
   */
  async reorder(roleIds: string[], level: FavoriteLevel = 'global'): Promise<void> {
    const filePath = level === 'global' 
      ? getGlobalFavoritesPath()
      : this.projectPath 
        ? getProjectFavoritesPath(this.projectPath)
        : null;
    
    if (!filePath) {
      throw new Error('No project path set for project-level favorites');
    }
    
    const favorites = await this.load(filePath);
    favorites.roles = roleIds;
    await this.save(filePath, favorites);
  }
}

// Singleton instance
export const favoriteManager = new FavoriteManager();
