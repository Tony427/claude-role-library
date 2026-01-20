# Architecture

System design and technical decisions for Claude Role Library.

## Design Principles

- **Cross-platform** - Support both Claude Code CLI and Claude Desktop
- **Decentralized** - Local-first, no central server required
- **Extensible** - Easy to add new source parsers and features
- **Human-readable** - YAML format for manual editing

## System Overview

```
┌────────────────────────────────────────────────────────────────┐
│                      Claude Interfaces                          │
│  ┌──────────────────────┐    ┌──────────────────────────────┐  │
│  │   Claude Code CLI    │    │       Claude Desktop         │  │
│  │   > /roles list      │    │   (via MCP Protocol)         │  │
│  │   > /roles use xxx   │    │                              │  │
│  └──────────────────────┘    └──────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
                               │
                               │ MCP Protocol (stdio)
                               ▼
┌────────────────────────────────────────────────────────────────┐
│                       MCP Server Layer                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                   claude-role-library                     │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────────────┐ │  │
│  │  │   Tools     │ │  Resources  │ │      Prompts        │ │  │
│  │  │ roles/list  │ │ active-role │ │ select-role         │ │  │
│  │  │ roles/use   │ │             │ │ transform-preview   │ │  │
│  │  │ roles/add   │ └─────────────┘ └─────────────────────┘ │  │
│  │  │ favorites/* │                                         │  │
│  │  │ sources/*   │                                         │  │
│  │  └─────────────┘                                         │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
                               │
                               │ Internal API
                               ▼
┌────────────────────────────────────────────────────────────────┐
│                         Core Layer                              │
│  ┌──────────────┐  ┌───────────────┐  ┌───────────────────┐    │
│  │ RoleManager  │  │FavoriteManager│  │    SyncEngine     │    │
│  │  create()    │  │  add()        │  │  checkUpdates()   │    │
│  │  get()       │  │  remove()     │  │  sync()           │    │
│  │  update()    │  │  list()       │  │  transform()      │    │
│  │  delete()    │  │               │  │                   │    │
│  │  search()    │  │               │  │                   │    │
│  └──────────────┘  └───────────────┘  └───────────────────┘    │
│  ┌──────────────┐  ┌───────────────┐  ┌───────────────────┐    │
│  │ IndexManager │  │ SourceManager │  │    Validators     │    │
│  └──────────────┘  └───────────────┘  └───────────────────┘    │
└────────────────────────────────────────────────────────────────┘
                               │
                               │ File I/O
                               ▼
┌────────────────────────────────────────────────────────────────┐
│                     Storage Layer (YAML)                        │
│  ~/.config/claude-role-library/                                 │
│  ├── config.yaml                                                │
│  ├── sources.yaml                                               │
│  ├── favorites.yaml                                             │
│  └── roles/{role-id}.yaml                                       │
│                                                                 │
│  {project}/.claude-role-library/                                │
│  └── favorites.yaml                                             │
└────────────────────────────────────────────────────────────────┘
```

## MCP Server Layer

### Tools

| Tool | Description | Parameters |
|------|-------------|------------|
| `roles_list` | List all roles | `limit`, `offset`, `category`, `tags` |
| `roles_search` | Search roles | `query`, `limit` |
| `roles_get` | Get role details | `id` |
| `roles_use` | Apply role to session | `id` |
| `roles_add` | Create new role | `name`, `prompt`, `tags`, ... |
| `roles_remove` | Delete role | `id` |
| `roles_import` | Import from URL | `url` |
| `roles_sync` | Sync single role | `id` |
| `roles_check_updates` | Check for updates | - |
| `favorites_list` | List favorites | `level` (global/project) |
| `favorites_add` | Add to favorites | `role_id` |
| `favorites_remove` | Remove from favorites | `role_id` |
| `sources_list` | List sources | - |
| `sources_add` | Add source | `type`, `url`, ... |
| `sources_remove` | Remove source | `id` |
| `sources_index` | Build source index | `source_id` |
| `sources_import_all` | Batch import from source | `source_id` |

### Resources

| URI | Description |
|-----|-------------|
| `claude-role-library://active-role` | Current active role prompt |
| `claude-role-library://roles/{id}` | Specific role prompt |

### Prompts

| Prompt | Description |
|--------|-------------|
| `select-role` | Interactive role selection |
| `transform-preview` | Preview format transformation |
| `analyze-prompt` | Analyze and suggest improvements |

## Core Components

### RoleManager

CRUD operations for roles:

```typescript
class RoleManager {
  create(input: CreateRoleInput): Role;
  get(id: string): Role | null;
  getAll(): Role[];
  update(id: string, updates: Partial<Role>): Role;
  delete(id: string): void;
  search(query: string): Role[];
  searchByTags(tags: string[]): Role[];
}
```

### FavoriteManager

Two-tier favorites management (global + project):

```typescript
class FavoriteManager {
  list(projectPath?: string): string[];
  add(roleId: string, level: 'global' | 'project'): void;
  remove(roleId: string, level: 'global' | 'project'): void;
  isFavorite(roleId: string): boolean;
  setLastUsed(roleId: string): void;
}
```

### SyncEngine

Source synchronization and content fetching:

```typescript
class SyncEngine {
  checkUpdates(roleId?: string): UpdateInfo[];
  syncRole(roleId: string): SyncResult;
  syncAll(): SyncResult[];
  fetchSource(url: string): string;
  transformToStandard(rawContent: string): TransformResult;
}
```

## Project Structure

```
claude-role-library/
├── src/
│   ├── index.ts              # Entry point
│   ├── server/               # MCP Server implementation
│   │   └── index.ts
│   ├── core/                 # Business logic
│   │   ├── role-manager.ts
│   │   ├── favorite-manager.ts
│   │   ├── source-manager.ts
│   │   ├── index-manager.ts
│   │   └── sync/
│   │       ├── sync-engine.ts
│   │       ├── github.ts
│   │       ├── parsers.ts
│   │       ├── transformer.ts
│   │       └── indexing.ts
│   ├── schemas/              # Zod validation schemas
│   │   ├── role.ts
│   │   ├── config.ts
│   │   ├── favorites.ts
│   │   ├── sources.ts
│   │   └── source-index.ts
│   └── utils/                # Utility functions
│       ├── paths.ts
│       ├── yaml.ts
│       └── id.ts
├── docs/
├── examples/
└── package.json
```

## Data Flow

### Role Application

```
User: /roles use senior-code-reviewer
                    │
                    ▼
        ┌───────────────────────┐
        │  MCP Tool: roles_use  │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  RoleManager.get(id)  │
        │  - Read YAML file     │
        │  - Validate schema    │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Set activeRole state │
        │  - Update last_used   │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Resource: active-role│
        │  - Compose prompt     │
        │  - Return to Claude   │
        └───────────────────────┘
```

### Source Sync

```
User: /roles sync senior-code-reviewer
                    │
                    ▼
        ┌───────────────────────┐
        │  SyncEngine.syncRole  │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Fetch source.raw_url │
        │  Calculate hash       │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │  Hash differs?        │
        │  - Transform content  │
        │  - Show diff          │
        │  - Confirm with user  │
        └───────────────────────┘
                    │
                    ▼ (confirmed)
        ┌───────────────────────┐
        │  Update local role    │
        │  - Update synced_at   │
        │  - Update source_hash │
        │  - Save YAML          │
        └───────────────────────┘
```

## Technical Decisions

### Why MCP?

| Consideration | MCP | Direct CLI | Browser Extension |
|---------------|-----|------------|-------------------|
| Claude Code CLI | Yes | Yes | No |
| Claude Desktop | Yes | No | No |
| Maintenance cost | Low | High | Medium |
| Official support | Yes | - | - |

MCP is the only solution supporting both CLI and Desktop.

### Why YAML?

| Consideration | YAML | JSON | SQLite |
|---------------|------|------|--------|
| Human-readable | Yes | Partial | No |
| Multiline strings | Yes | No | Yes |
| Manual editing | Yes | Partial | No |
| Git-friendly | Yes | Yes | No |
| Performance | Medium | High | High |

YAML is optimal for user-editable configuration files.

### Why TypeScript?

- Official MCP SDK is TypeScript-first
- Type safety reduces runtime errors
- Mature ecosystem with excellent tooling

## Security

- **Local storage** - All data stored locally, no external transmission
- **HTTPS only** - Only HTTPS sources supported
- **User confirmation** - Sync changes require explicit approval
- **No execution** - Prompts are text-only, no code execution

## Performance

- **Lazy loading** - Role lists load metadata only; full content on demand
- **Caching** - Source hash caching for update checks
- **Batch operations** - Reduce I/O through batching

## Extension Points

- **New source types** - Add fetchers in `SyncEngine`
- **New tools** - Add handlers in `server/`
- **Schema migration** - Version-based migration via `schema_version`
- **Custom parsers** - Register via `registerParser()`
