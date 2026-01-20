/**
 * MCP Tool Definitions
 *
 * Contains all tool schemas for the Claude Role Library MCP server.
 */

import type { Tool } from '@modelcontextprotocol/sdk/types.js';

/**
 * Role management tools
 */
export const roleTools: Tool[] = [
  {
    name: 'roles_list',
    description: 'List all available roles',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          description: 'Filter by category',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of roles to return',
        },
      },
    },
  },
  {
    name: 'roles_search',
    description: 'Search roles by name, description, or tags',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query',
        },
      },
      required: ['query'],
    },
  },
  {
    name: 'roles_get',
    description: 'Get details of a specific role',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Role ID',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'roles_use',
    description: 'Activate a role for this session. The role\'s prompt will be used as context.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Role ID to activate',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'roles_add',
    description: 'Add a new role',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Role name',
        },
        description: {
          type: 'string',
          description: 'Role description',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags for categorization',
        },
        category: {
          type: 'string',
          description: 'Category',
        },
        role_prompt: {
          type: 'string',
          description: 'The role definition prompt (required)',
        },
        context: {
          type: 'string',
          description: 'Additional context',
        },
        constraints: {
          type: 'array',
          items: { type: 'string' },
          description: 'Constraints for the role',
        },
        output_format: {
          type: 'string',
          description: 'Expected output format',
        },
      },
      required: ['name', 'role_prompt'],
    },
  },
  {
    name: 'roles_remove',
    description: 'Remove a role',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Role ID to remove',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'roles_current',
    description: 'Get the currently active role',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'roles_clear',
    description: 'Clear the currently active role',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
];

/**
 * Favorite management tools
 */
export const favoriteTools: Tool[] = [
  {
    name: 'favorites_list',
    description: 'List favorite roles',
    inputSchema: {
      type: 'object',
      properties: {
        level: {
          type: 'string',
          enum: ['global', 'project'],
          description: 'Favorites level (global or project)',
        },
      },
    },
  },
  {
    name: 'favorites_add',
    description: 'Add a role to favorites',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Role ID to add to favorites',
        },
        level: {
          type: 'string',
          enum: ['global', 'project'],
          description: 'Favorites level (default: global)',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'favorites_remove',
    description: 'Remove a role from favorites',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Role ID to remove from favorites',
        },
        level: {
          type: 'string',
          enum: ['global', 'project'],
          description: 'Favorites level (default: global)',
        },
      },
      required: ['id'],
    },
  },
];

/**
 * Source management tools
 */
export const sourceTools: Tool[] = [
  {
    name: 'sources_list',
    description: 'List all configured prompt sources',
    inputSchema: {
      type: 'object',
      properties: {
        enabled_only: {
          type: 'boolean',
          description: 'Only show enabled sources',
        },
      },
    },
  },
  {
    name: 'sources_add',
    description: 'Add a new prompt source (e.g., GitHub repository)',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'Name for this source',
        },
        type: {
          type: 'string',
          enum: ['github', 'url'],
          description: 'Source type',
        },
        url: {
          type: 'string',
          description: 'Source URL (e.g., https://github.com/user/repo)',
        },
        branch: {
          type: 'string',
          description: 'Git branch (for GitHub sources)',
        },
        path: {
          type: 'string',
          description: 'Path within repository (for GitHub sources)',
        },
      },
      required: ['name', 'type', 'url'],
    },
  },
  {
    name: 'sources_remove',
    description: 'Remove a prompt source',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Source ID to remove',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'sources_enable',
    description: 'Enable a prompt source',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Source ID to enable',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'sources_disable',
    description: 'Disable a prompt source',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'Source ID to disable',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'sources_search',
    description: 'Search for roles from configured sources (GitHub repos, etc.). This searches remotely and shows available roles you can import.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (keywords to match in file names)',
        },
        source_id: {
          type: 'string',
          description: 'Specific source ID to search (optional, searches all enabled sources if not specified)',
        },
        limit: {
          type: 'number',
          description: 'Maximum results per source (default: 10)',
        },
      },
    },
  },
];

/**
 * Sync and import tools
 */
export const syncTools: Tool[] = [
  {
    name: 'roles_import',
    description: 'Import a role from a URL (GitHub, raw URL, etc.)',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'URL to import from',
        },
        name: {
          type: 'string',
          description: 'Custom name for the role (optional)',
        },
        category: {
          type: 'string',
          description: 'Category to assign (optional)',
        },
        tags: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tags to assign (optional)',
        },
      },
      required: ['url'],
    },
  },
  {
    name: 'roles_check_updates',
    description: 'Check if any roles have updates available from their sources',
    inputSchema: {
      type: 'object',
      properties: {
        role_id: {
          type: 'string',
          description: 'Check a specific role (optional, checks all if not specified)',
        },
      },
    },
  },
  {
    name: 'roles_sync',
    description: 'Sync a role from its source to get latest version',
    inputSchema: {
      type: 'object',
      properties: {
        role_id: {
          type: 'string',
          description: 'Role ID to sync',
        },
      },
      required: ['role_id'],
    },
  },
  {
    name: 'sources_import_all',
    description: 'Import all roles from a source (GitHub repository)',
    inputSchema: {
      type: 'object',
      properties: {
        source_id: {
          type: 'string',
          description: 'Source ID to import from',
        },
        limit: {
          type: 'number',
          description: 'Maximum number of roles to import',
        },
      },
      required: ['source_id'],
    },
  },
  {
    name: 'sources_index',
    description: 'Build or update the index for a source. This fetches all prompts metadata (name, description, tags) to enable searching. May take 1-2 minutes for large sources.',
    inputSchema: {
      type: 'object',
      properties: {
        source_id: {
          type: 'string',
          description: 'Source ID to index (optional, indexes all enabled sources if not specified)',
        },
      },
    },
  },
];

/**
 * All tools combined
 */
export const allTools: Tool[] = [
  ...roleTools,
  ...favoriteTools,
  ...sourceTools,
  ...syncTools,
];
