/**
 * MCP Tool Handlers
 *
 * Contains all tool handler implementations for the Claude Role Library MCP server.
 */

import { roleManager } from '../../core/role-manager.js';
import { favoriteManager } from '../../core/favorite-manager.js';
import { sourceManager } from '../../core/source-manager.js';
import { indexManager } from '../../core/index-manager.js';
import { syncEngine } from '../../core/sync/sync-engine.js';
import { buildSourceIndex, buildAllSourceIndexes } from '../../core/sync/indexing.js';
import { getIndexAgeDays } from '../../schemas/source-index.js';
import { serverState } from '../state.js';
import type { SourceType } from '../../schemas/sources.js';

/**
 * Tool handler result type
 */
export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError?: boolean;
}

/**
 * Tool arguments type
 */
type ToolArgs = Record<string, unknown> | undefined;

/**
 * Handle roles_list tool
 */
async function handleRolesList(args: ToolArgs): Promise<ToolResult> {
  let roles = await roleManager.getAll();

  if (args?.category) {
    roles = roles.filter(r =>
      r.metadata.category?.toLowerCase() === String(args.category).toLowerCase()
    );
  }

  if (args?.limit && typeof args.limit === 'number') {
    roles = roles.slice(0, args.limit);
  }

  const result = roles.map(r => ({
    id: r.metadata.id,
    name: r.metadata.name,
    description: r.metadata.description,
    tags: r.metadata.tags,
    category: r.metadata.category,
  }));

  return {
    content: [
      {
        type: 'text',
        text: roles.length > 0
          ? `Found ${roles.length} role(s):\n\n${JSON.stringify(result, null, 2)}`
          : 'No roles found. Use roles_add to create one.',
      },
    ],
  };
}

/**
 * Handle roles_search tool
 */
async function handleRolesSearch(args: ToolArgs): Promise<ToolResult> {
  const query = String(args?.query || '');

  // Check for expired indexes and build warning message
  let expiryWarning = '';
  const expiredSources = await indexManager.getExpiredSourcesToAsk(30);
  if (expiredSources.length > 0) {
    const sourceNames: string[] = [];
    for (const sid of expiredSources) {
      const idx = await indexManager.getSourceIndex(sid);
      if (idx) {
        const age = getIndexAgeDays(idx);
        sourceNames.push(`${idx.source_name} (${age} days old)`);
      }
    }
    if (sourceNames.length > 0) {
      expiryWarning = `⚠️ **Index Update Available**\nThe following source indexes are outdated:\n${sourceNames.map(n => `- ${n}`).join('\n')}\n\nUse \`sources_index\` to update them.\n\n---\n\n`;
      for (const sid of expiredSources) {
        indexManager.markAskedInSession(sid);
      }
    }
  }

  // Search local imported roles
  const localRoles = await roleManager.search(query);

  // Search indexed roles (not yet imported)
  const importedIds = new Set(localRoles.map(r => r.metadata.id));
  const indexResults = await indexManager.search(query, importedIds);

  // Filter out already imported from index results
  const availableToImport = indexResults.filter(r => !r.isImported);

  if (localRoles.length === 0 && availableToImport.length === 0) {
    let noResultsMsg = `No roles found matching "${query}".`;

    const indexedSourceIds = await indexManager.getIndexedSourceIds();
    if (indexedSourceIds.length === 0) {
      const sources = await sourceManager.getAll();
      if (sources.length > 0) {
        noResultsMsg += `\n\n💡 **Tip:** Run \`sources_index\` to index your sources for better search results.`;
      } else {
        noResultsMsg += `\n\n💡 **Tips:**\n- Use \`roles_add\` to create a new role\n- Use \`sources_add\` to add a prompt source\n- Use \`roles_import url="..."\` to import from a URL`;
      }
    }

    return {
      content: [{ type: 'text', text: expiryWarning + noResultsMsg }],
    };
  }

  // Build formatted output
  let output = expiryWarning;
  output += `## 🔍 Search Results: "${query}"\n\n`;

  if (localRoles.length > 0) {
    output += `### ✅ Imported (${localRoles.length})\n\n`;

    for (const role of localRoles) {
      output += `**${role.metadata.name}** \`${role.metadata.id}\`\n`;

      if (role.metadata.description) {
        output += `${role.metadata.description}\n`;
      }

      const meta: string[] = [];
      if (role.metadata.tags && role.metadata.tags.length > 0) {
        meta.push(`Tags: ${role.metadata.tags.join(', ')}`);
      }
      if (role.metadata.category) {
        meta.push(`Category: ${role.metadata.category}`);
      }
      if (role.source?.type) {
        meta.push(`Source: ${role.source.type}`);
      }
      if (meta.length > 0) {
        output += `*${meta.join(' | ')}*\n`;
      }
      output += '\n';
    }
  }

  if (availableToImport.length > 0) {
    output += `### 📦 Available to Import (${availableToImport.length})\n\n`;

    for (const result of availableToImport) {
      output += `**${result.role.name || result.role.file_name}**\n`;

      if (result.role.description) {
        output += `${result.role.description}\n`;
      }

      const meta: string[] = [];
      if (result.role.tags && result.role.tags.length > 0) {
        meta.push(`Tags: ${result.role.tags.join(', ')}`);
      }
      if (result.role.category) {
        meta.push(`Category: ${result.role.category}`);
      }
      meta.push(`Source: ${result.sourceName}`);
      output += `*${meta.join(' | ')}*\n`;

      output += `→ \`roles_import url="${result.role.url}"\`\n\n`;
    }
  }

  output += `---\n`;
  output += `📊 ${localRoles.length} imported, ${availableToImport.length} available to import\n`;
  if (localRoles.length > 0) {
    output += `Use \`roles_use <id>\` to activate an imported role.`;
  }

  return {
    content: [{ type: 'text', text: output }],
  };
}

/**
 * Handle roles_get tool
 */
async function handleRolesGet(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  const role = await roleManager.get(id);

  if (!role) {
    return {
      content: [{ type: 'text', text: `Role "${id}" not found.` }],
      isError: true,
    };
  }

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(role, null, 2),
      },
    ],
  };
}

/**
 * Handle roles_use tool
 */
async function handleRolesUse(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  const role = await roleManager.get(id);

  if (!role) {
    return {
      content: [{ type: 'text', text: `Role "${id}" not found.` }],
      isError: true,
    };
  }

  serverState.setActiveRole(role);
  await favoriteManager.setLastUsed(id);

  const prompt = roleManager.composePrompt(role);

  return {
    content: [
      {
        type: 'text',
        text: `✅ Activated role: "${role.metadata.name}"\n\nThe following context is now active:\n\n---\n${prompt}\n---\n\nI will now respond according to this role.`,
      },
    ],
  };
}

/**
 * Handle roles_add tool
 */
async function handleRolesAdd(args: ToolArgs): Promise<ToolResult> {
  const role = await roleManager.create({
    name: String(args?.name || ''),
    description: args?.description ? String(args.description) : undefined,
    tags: Array.isArray(args?.tags) ? args.tags.map(String) : undefined,
    category: args?.category ? String(args.category) : undefined,
    prompt: {
      role: String(args?.role_prompt || ''),
      context: args?.context ? String(args.context) : undefined,
      constraints: Array.isArray(args?.constraints) ? args.constraints.map(String) : undefined,
      output_format: args?.output_format ? String(args.output_format) : undefined,
    },
  });

  return {
    content: [
      {
        type: 'text',
        text: `✅ Created role "${role.metadata.name}" (ID: ${role.metadata.id})`,
      },
    ],
  };
}

/**
 * Handle roles_remove tool
 */
async function handleRolesRemove(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  await roleManager.delete(id);

  // Clear active role if it was the deleted one
  if (serverState.activeRole?.metadata.id === id) {
    serverState.clearActiveRole();
  }

  return {
    content: [
      { type: 'text', text: `✅ Removed role "${id}"` },
    ],
  };
}

/**
 * Handle roles_current tool
 */
async function handleRolesCurrent(): Promise<ToolResult> {
  const activeRole = serverState.activeRole;

  if (!activeRole) {
    return {
      content: [
        { type: 'text', text: 'No role is currently active. Use roles_use to activate one.' },
      ],
    };
  }

  return {
    content: [
      {
        type: 'text',
        text: `Currently active role: "${activeRole.metadata.name}" (ID: ${activeRole.metadata.id})\n\nDescription: ${activeRole.metadata.description || 'N/A'}`,
      },
    ],
  };
}

/**
 * Handle roles_clear tool
 */
async function handleRolesClear(): Promise<ToolResult> {
  serverState.clearActiveRole();
  return {
    content: [
      { type: 'text', text: '✅ Cleared active role. Returning to default behavior.' },
    ],
  };
}

/**
 * Handle favorites_list tool
 */
async function handleFavoritesList(args: ToolArgs): Promise<ToolResult> {
  const level = args?.level as 'global' | 'project' | undefined;
  const favorites = await favoriteManager.list(level);

  return {
    content: [
      {
        type: 'text',
        text: favorites.length > 0
          ? `Favorite roles (${level || 'all'}):\n\n${favorites.map((id, i) => `${i + 1}. ${id}`).join('\n')}`
          : 'No favorites yet. Use favorites_add to add some.',
      },
    ],
  };
}

/**
 * Handle favorites_add tool
 */
async function handleFavoritesAdd(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  const level = (args?.level as 'global' | 'project') || 'global';

  const role = await roleManager.get(id);
  if (!role) {
    return {
      content: [{ type: 'text', text: `Role "${id}" not found.` }],
      isError: true,
    };
  }

  await favoriteManager.add(id, level);

  return {
    content: [
      { type: 'text', text: `✅ Added "${id}" to ${level} favorites` },
    ],
  };
}

/**
 * Handle favorites_remove tool
 */
async function handleFavoritesRemove(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  const level = (args?.level as 'global' | 'project') || 'global';

  await favoriteManager.remove(id, level);

  return {
    content: [
      { type: 'text', text: `✅ Removed "${id}" from ${level} favorites` },
    ],
  };
}

/**
 * Handle sources_list tool
 */
async function handleSourcesList(args: ToolArgs): Promise<ToolResult> {
  const enabledOnly = args?.enabled_only === true;
  const sources = enabledOnly
    ? await sourceManager.getEnabled()
    : await sourceManager.getAll();

  if (sources.length === 0) {
    return {
      content: [
        { type: 'text', text: 'No sources configured. Use sources_add to add one.' },
      ],
    };
  }

  const result = sources.map(s => ({
    id: s.id,
    name: s.name,
    type: s.type,
    url: s.url,
    enabled: s.enabled,
  }));

  return {
    content: [
      {
        type: 'text',
        text: `Found ${sources.length} source(s):\n\n${JSON.stringify(result, null, 2)}`,
      },
    ],
  };
}

/**
 * Handle sources_add tool
 */
async function handleSourcesAdd(args: ToolArgs): Promise<ToolResult> {
  const name = String(args?.name || '');
  const type = String(args?.type || 'github') as SourceType;
  const url = String(args?.url || '');

  const options: Record<string, unknown> = {};
  if (args?.branch) options.branch = String(args.branch);
  if (args?.path) options.path = String(args.path);

  const source = await sourceManager.add({
    name,
    type,
    url,
    options: Object.keys(options).length > 0 ? options : undefined,
  });

  return {
    content: [
      { type: 'text', text: `✅ Added source "${source.name}" (ID: ${source.id})` },
    ],
  };
}

/**
 * Handle sources_remove tool
 */
async function handleSourcesRemove(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  await sourceManager.remove(id);
  return {
    content: [
      { type: 'text', text: `✅ Removed source "${id}"` },
    ],
  };
}

/**
 * Handle sources_enable tool
 */
async function handleSourcesEnable(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  await sourceManager.enable(id);
  return {
    content: [
      { type: 'text', text: `✅ Enabled source "${id}"` },
    ],
  };
}

/**
 * Handle sources_disable tool
 */
async function handleSourcesDisable(args: ToolArgs): Promise<ToolResult> {
  const id = String(args?.id || '');
  await sourceManager.disable(id);
  return {
    content: [
      { type: 'text', text: `✅ Disabled source "${id}"` },
    ],
  };
}

/**
 * Handle roles_import tool
 */
async function handleRolesImport(args: ToolArgs): Promise<ToolResult> {
  const url = String(args?.url || '');
  const result = await syncEngine.importFromUrl(url, {
    name: args?.name ? String(args.name) : undefined,
    category: args?.category ? String(args.category) : undefined,
    tags: Array.isArray(args?.tags) ? args.tags.map(String) : undefined,
  });

  if (result.success) {
    return {
      content: [
        { type: 'text', text: `✅ ${result.message}\nRole ID: ${result.roleId}` },
      ],
    };
  } else {
    return {
      content: [{ type: 'text', text: `❌ Import failed: ${result.message}` }],
      isError: true,
    };
  }
}

/**
 * Handle roles_check_updates tool
 */
async function handleRolesCheckUpdates(args: ToolArgs): Promise<ToolResult> {
  if (args?.role_id) {
    const result = await syncEngine.checkUpdate(String(args.role_id));

    if (result.error) {
      return {
        content: [{ type: 'text', text: `Error: ${result.error}` }],
        isError: true,
      };
    }

    return {
      content: [
        {
          type: 'text',
          text: result.hasUpdate
            ? `🔄 Update available for "${result.roleName}"`
            : `✅ "${result.roleName}" is up to date`,
        },
      ],
    };
  }

  // Check all roles
  const results = await syncEngine.checkAllUpdates();

  if (results.length === 0) {
    return {
      content: [
        { type: 'text', text: 'No roles with syncable sources found.' },
      ],
    };
  }

  const updates = results.filter(r => r.hasUpdate);
  const errors = results.filter(r => r.error);

  let text = `Checked ${results.length} role(s):\n\n`;

  if (updates.length > 0) {
    text += `🔄 Updates available (${updates.length}):\n`;
    for (const u of updates) {
      text += `  - ${u.roleName} (${u.roleId})\n`;
    }
    text += '\n';
  }

  if (errors.length > 0) {
    text += `⚠️ Errors (${errors.length}):\n`;
    for (const e of errors) {
      text += `  - ${e.roleName}: ${e.error}\n`;
    }
    text += '\n';
  }

  const upToDate = results.length - updates.length - errors.length;
  if (upToDate > 0) {
    text += `✅ Up to date: ${upToDate} role(s)`;
  }

  return {
    content: [{ type: 'text', text }],
  };
}

/**
 * Handle roles_sync tool
 */
async function handleRolesSync(args: ToolArgs): Promise<ToolResult> {
  const roleId = String(args?.role_id || '');
  const result = await syncEngine.syncRole(roleId);

  if (result.success) {
    return {
      content: [
        { type: 'text', text: `✅ ${result.message}` },
      ],
    };
  } else {
    return {
      content: [{ type: 'text', text: `❌ Sync failed: ${result.message}` }],
      isError: result.action === 'error',
    };
  }
}

/**
 * Handle sources_import_all tool
 */
async function handleSourcesImportAll(args: ToolArgs): Promise<ToolResult> {
  const sourceId = String(args?.source_id || '');
  const limit = typeof args?.limit === 'number' ? args.limit : undefined;

  const results = await syncEngine.importFromSource(sourceId, { limit });

  const successful = results.filter(r => r.success);
  const failed = results.filter(r => !r.success);

  let text = `Import results:\n\n`;
  text += `✅ Successful: ${successful.length}\n`;

  if (successful.length > 0) {
    for (const r of successful) {
      text += `  - ${r.roleId}\n`;
    }
  }

  if (failed.length > 0) {
    text += `\n❌ Failed: ${failed.length}\n`;
    for (const r of failed) {
      text += `  - ${r.message}\n`;
    }
  }

  return {
    content: [{ type: 'text', text }],
  };
}

/**
 * Handle sources_index tool
 */
async function handleSourcesIndex(args: ToolArgs): Promise<ToolResult> {
  const sourceId = args?.source_id ? String(args.source_id) : undefined;

  const progressMessages: string[] = [];

  const onProgress = (progress: { phase: string; sourceName: string; current: number; total: number; message: string }) => {
    progressMessages.push(progress.message);
  };

  if (sourceId) {
    const result = await buildSourceIndex(sourceId, onProgress);

    let output = progressMessages.join('\n') + '\n\n';

    if (result.success) {
      output += `✅ ${result.message}`;
      if (result.newCount > 0) {
        output += `\n📊 New roles indexed: ${result.newCount}`;
      }
    } else {
      output += `❌ ${result.message}`;
      if (result.error) {
        output += `\nError: ${result.error}`;
      }
    }

    return {
      content: [{ type: 'text', text: output }],
    };
  } else {
    const sources = await sourceManager.getEnabled();

    if (sources.length === 0) {
      return {
        content: [
          { type: 'text', text: 'No enabled sources to index.\n\nAdd a source first with `sources_add`.' },
        ],
      };
    }

    const results = await buildAllSourceIndexes(onProgress);

    let output = '## Indexing Results\n\n';

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    if (successful.length > 0) {
      output += `### ✅ Successful (${successful.length})\n`;
      for (const r of successful) {
        output += `- **${r.sourceName}**: ${r.totalIndexed} roles`;
        if (r.newCount > 0) {
          output += ` (${r.newCount} new)`;
        }
        output += '\n';
      }
      output += '\n';
    }

    if (failed.length > 0) {
      output += `### ❌ Failed (${failed.length})\n`;
      for (const r of failed) {
        output += `- **${r.sourceName}**: ${r.error}\n`;
      }
    }

    const totalIndexed = results.reduce((sum, r) => sum + r.totalIndexed, 0);
    output += `\n---\n📊 Total indexed: ${totalIndexed} roles`;

    return {
      content: [{ type: 'text', text: output }],
    };
  }
}

/**
 * Tool handler registry
 */
const toolHandlers: Record<string, (args: ToolArgs) => Promise<ToolResult>> = {
  roles_list: handleRolesList,
  roles_search: handleRolesSearch,
  roles_get: handleRolesGet,
  roles_use: handleRolesUse,
  roles_add: handleRolesAdd,
  roles_remove: handleRolesRemove,
  roles_current: handleRolesCurrent,
  roles_clear: handleRolesClear,
  favorites_list: handleFavoritesList,
  favorites_add: handleFavoritesAdd,
  favorites_remove: handleFavoritesRemove,
  sources_list: handleSourcesList,
  sources_add: handleSourcesAdd,
  sources_remove: handleSourcesRemove,
  sources_enable: handleSourcesEnable,
  sources_disable: handleSourcesDisable,
  roles_import: handleRolesImport,
  roles_check_updates: handleRolesCheckUpdates,
  roles_sync: handleRolesSync,
  sources_import_all: handleSourcesImportAll,
  sources_index: handleSourcesIndex,
};

/**
 * Handle a tool call
 */
export async function handleToolCall(name: string, args: ToolArgs): Promise<ToolResult> {
  const handler = toolHandlers[name];

  if (!handler) {
    return {
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
      isError: true,
    };
  }

  try {
    return await handler(args);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    };
  }
}
