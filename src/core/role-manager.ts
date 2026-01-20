import { parse, stringify } from 'yaml';
import { 
  RoleSchema, 
  CreateRoleInputSchema,
  type Role, 
  type CreateRoleInput,
  CURRENT_SCHEMA_VERSION 
} from '../schemas/role.js';
import { 
  getRolesDir, 
  getRolePath, 
  ensureAllDirsAsync, 
  pathExistsAsync,
  listRoleIdsAsync
} from '../utils/paths.js';
import { generateRoleId } from '../utils/id.js';
import * as fs from 'fs/promises';

/**
 * RoleManager handles all CRUD operations for roles
 */
export class RoleManager {
  private initialized = false;

  /**
   * Ensure directories exist before any operation
   */
  async init(): Promise<void> {
    if (this.initialized) return;
    await ensureAllDirsAsync();
    this.initialized = true;
  }

  /**
   * Create a new role
   */
  async create(input: CreateRoleInput): Promise<Role> {
    await this.init();
    
    // Validate input
    const validatedInput = CreateRoleInputSchema.parse(input);
    
    // Generate ID from name
    const id = generateRoleId(validatedInput.name);
    
    // Check if role already exists
    if (await this.exists(id)) {
      throw new Error(`Role with ID "${id}" already exists`);
    }
    
    const now = new Date().toISOString();
    
    // Build complete role object
    const role: Role = {
      schema_version: CURRENT_SCHEMA_VERSION,
      metadata: {
        id,
        name: validatedInput.name,
        original_name: validatedInput.original_name,
        description: validatedInput.description,
        tags: validatedInput.tags ?? [],
        category: validatedInput.category,
        created_at: now,
        updated_at: now,
      },
      source: validatedInput.source,
      prompt: validatedInput.prompt,
    };
    
    // Validate complete role
    const validatedRole = RoleSchema.parse(role);
    
    // Save to file
    await this.save(validatedRole);
    
    return validatedRole;
  }

  /**
   * Get a role by ID
   */
  async get(id: string): Promise<Role | null> {
    await this.init();
    
    const filePath = getRolePath(id);
    
    if (!(await pathExistsAsync(filePath))) {
      return null;
    }
    
    const content = await fs.readFile(filePath, 'utf-8');
    const data = parse(content);
    
    return RoleSchema.parse(data);
  }

  /**
   * Get all roles
   */
  async getAll(): Promise<Role[]> {
    await this.init();
    
    const ids = await listRoleIdsAsync();
    const roles: Role[] = [];
    
    for (const id of ids) {
      const role = await this.get(id);
      if (role) {
        roles.push(role);
      }
    }
    
    return roles;
  }

  /**
   * Update a role
   */
  async update(id: string, updates: Partial<CreateRoleInput>): Promise<Role> {
    await this.init();
    
    const existing = await this.get(id);
    if (!existing) {
      throw new Error(`Role with ID "${id}" not found`);
    }
    
    const now = new Date().toISOString();
    
    // Merge updates
    const updated: Role = {
      ...existing,
      metadata: {
        ...existing.metadata,
        name: updates.name ?? existing.metadata.name,
        original_name: updates.original_name ?? existing.metadata.original_name,
        description: updates.description ?? existing.metadata.description,
        tags: updates.tags ?? existing.metadata.tags,
        category: updates.category ?? existing.metadata.category,
        updated_at: now,
      },
      source: updates.source ?? existing.source,
      prompt: updates.prompt ?? existing.prompt,
    };
    
    // Validate and save
    const validatedRole = RoleSchema.parse(updated);
    await this.save(validatedRole);
    
    return validatedRole;
  }

  /**
   * Delete a role
   */
  async delete(id: string): Promise<void> {
    await this.init();
    
    const filePath = getRolePath(id);
    
    if (!(await pathExistsAsync(filePath))) {
      throw new Error(`Role with ID "${id}" not found`);
    }
    
    await fs.unlink(filePath);
  }

  /**
   * Check if a role exists
   */
  async exists(id: string): Promise<boolean> {
    await this.init();
    return pathExistsAsync(getRolePath(id));
  }

  /**
   * Search roles by query (searches name, description, tags)
   */
  async search(query: string): Promise<Role[]> {
    const allRoles = await this.getAll();
    const lowerQuery = query.toLowerCase();
    
    return allRoles.filter((role) => {
      const nameMatch = role.metadata.name.toLowerCase().includes(lowerQuery);
      const descMatch = role.metadata.description?.toLowerCase().includes(lowerQuery);
      const tagMatch = role.metadata.tags.some((tag) => 
        tag.toLowerCase().includes(lowerQuery)
      );
      const categoryMatch = role.metadata.category?.toLowerCase().includes(lowerQuery);
      
      return nameMatch || descMatch || tagMatch || categoryMatch;
    });
  }

  /**
   * Search roles by tags
   */
  async searchByTags(tags: string[]): Promise<Role[]> {
    const allRoles = await this.getAll();
    const lowerTags = tags.map((t) => t.toLowerCase());
    
    return allRoles.filter((role) => 
      role.metadata.tags.some((tag) => 
        lowerTags.includes(tag.toLowerCase())
      )
    );
  }

  /**
   * Search roles by category
   */
  async searchByCategory(category: string): Promise<Role[]> {
    const allRoles = await this.getAll();
    const lowerCategory = category.toLowerCase();
    
    return allRoles.filter((role) => 
      role.metadata.category?.toLowerCase() === lowerCategory
    );
  }

  /**
   * List all role IDs
   */
  async listIds(): Promise<string[]> {
    await this.init();
    return listRoleIdsAsync();
  }

  /**
   * Save a role to file
   */
  private async save(role: Role): Promise<void> {
    const filePath = getRolePath(role.metadata.id);
    const content = stringify(role, { indent: 2 });
    await fs.writeFile(filePath, content, 'utf-8');
  }

  /**
   * Compose the full prompt from a role
   * This is what gets sent to Claude as context
   */
  composePrompt(role: Role): string {
    const parts: string[] = [];
    
    // Role definition (required)
    parts.push(role.prompt.role);
    
    // Context (optional)
    if (role.prompt.context) {
      parts.push('');
      parts.push(role.prompt.context);
    }
    
    // Constraints (optional)
    if (role.prompt.constraints && role.prompt.constraints.length > 0) {
      parts.push('');
      parts.push('## Constraints');
      for (const constraint of role.prompt.constraints) {
        parts.push(`- ${constraint}`);
      }
    }
    
    // Output format (optional)
    if (role.prompt.output_format) {
      parts.push('');
      parts.push('## Output Format');
      parts.push(role.prompt.output_format);
    }
    
    return parts.join('\n');
  }
}

// Singleton instance
export const roleManager = new RoleManager();
