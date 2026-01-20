# Development Roadmap

Development progress tracking for Claude Role Library.

## Status Legend

| Symbol | Status |
|--------|--------|
| [ ] | Not Started |
| [~] | In Progress |
| [x] | Completed |
| [-] | On Hold |

## Phase 1: MVP

**Goal:** Core infrastructure for local role management.

### 1.1 Project Setup

| Task | Status | Notes |
|------|--------|-------|
| Initialize Bun project | [x] | Using Bun instead of Node.js |
| Configure TypeScript | [x] | Native Bun support |
| Install MCP SDK | [x] | @modelcontextprotocol/sdk |
| Create project structure | [x] | src/server, src/core, src/schemas, src/utils |
| Setup ESLint + Prettier | [ ] | Optional |

### 1.2 Schema Definition

| Task | Status | Notes |
|------|--------|-------|
| Role schema (Zod) | [x] | src/schemas/role.ts (21 tests) |
| Config schema | [x] | src/schemas/config.ts (19 tests) |
| Favorites schema | [x] | src/schemas/favorites.ts (11 tests) |
| Example YAML files | [x] | examples/roles/ (3 examples) |

### 1.3 Core Engine

| Task | Status | Notes |
|------|--------|-------|
| RoleManager (CRUD) | [x] | src/core/role-manager.ts |
| ConfigManager | [ ] | Deferred to Phase 2 |
| FavoriteManager | [x] | src/core/favorite-manager.ts |
| Path utilities | [x] | src/utils/paths.ts (23 tests) |
| YAML utilities | [x] | src/utils/yaml.ts (21 tests) |
| ID generator | [x] | src/utils/id.ts (25 tests) |

### 1.4 MCP Server

| Task | Status | Notes |
|------|--------|-------|
| Server entry point | [x] | src/server/index.ts |
| Tool: `roles_list` | [x] | List all roles |
| Tool: `roles_search` | [x] | Search by name/tag |
| Tool: `roles_get` | [x] | Get role details |
| Tool: `roles_use` | [x] | Apply role to session |
| Tool: `roles_add` | [x] | Create new role |
| Tool: `roles_remove` | [x] | Delete role |
| Tool: `favorites_add` | [x] | Add to favorites |
| Tool: `favorites_remove` | [x] | Remove from favorites |
| Tool: `favorites_list` | [x] | List favorites |
| Resource: `active-role` | [x] | Current role prompt |
| Prompt: `select-role` | [x] | Interactive selection |

### 1.5 Testing & Documentation

| Task | Status | Notes |
|------|--------|-------|
| README.md | [x] | Installation and usage |
| Claude Code CLI integration | [x] | Tested |
| Claude Desktop integration | [x] | Tested |
| Example roles | [x] | 3 common roles |

### Phase 1 Completion Criteria

- [x] `/roles` commands work in Claude Code CLI
- [x] MCP integration works in Claude Desktop
- [x] CRUD operations for roles
- [x] Favorites management
- [x] Role prompts apply correctly

## Phase 2: Smart Sync

**Goal:** GitHub source sync with AI-assisted format conversion.

### 2.1 Source Management

| Task | Status | Notes |
|------|--------|-------|
| Source schema | [x] | src/schemas/sources.ts |
| SourceManager | [x] | src/core/source-manager.ts (18 tests) |
| Tool: `sources_add` | [x] | Add source |
| Tool: `sources_list` | [x] | List sources |
| Tool: `sources_remove` | [x] | Remove source |
| Tool: `sources_enable` | [x] | Enable source |
| Tool: `sources_disable` | [x] | Disable source |

### 2.2 Sync Engine

| Task | Status | Notes |
|------|--------|-------|
| GitHub URL utilities | [x] | src/core/sync/github.ts (16 tests) |
| GitHub raw file fetcher | [x] | |
| Hash diff detection | [x] | |
| YAML/Markdown parsing | [x] | |
| SyncEngine | [x] | src/core/sync/sync-engine.ts (11 tests) |
| Tool: `roles_import` | [x] | Import from URL |
| Tool: `roles_sync` | [x] | Sync single role |
| Tool: `roles_check_updates` | [x] | Check for updates |
| Tool: `sources_import_all` | [x] | Batch import |

### 2.3 Sync Configuration

| Task | Status | Notes |
|------|--------|-------|
| sync_mode config | [x] | manual/auto in schema |
| Sync confirmation flow | [ ] | Deferred to Phase 3 |
| Version tracking | [x] | source_hash tracking |

### 2.4 Project-level Support

| Task | Status | Notes |
|------|--------|-------|
| Project directory detection | [x] | Completed in Phase 1 |
| Project favorites | [x] | Completed in Phase 1 |
| Favorites priority resolution | [x] | Project > Global |

### Phase 2 Completion Criteria

- [x] Add GitHub sources
- [x] Detect source updates
- [x] Import from URL
- [x] Batch import from source
- [x] Manual sync mode
- [x] Project-level favorites

## Phase 3: Advanced Features (Current)

**Goal:** Additional source support and community features.

### 3.1 AI-Assisted Transformation

| Task | Status | Notes |
|------|--------|-------|
| Transformer module | [x] | src/core/sync/transformer.ts (28 tests) |
| Structure analysis | [x] | analyzePromptStructure() |
| Smart content parsing | [x] | smartParseContent() |
| AI transform prompt | [x] | generateTransformPrompt() |
| Transform diff preview | [x] | generateTransformDiff() |
| Prompt: `transform-preview` | [x] | Interactive preview |
| Prompt: `analyze-prompt` | [x] | Analysis and suggestions |

### 3.2 Source Parsers

| Task | Status | Notes |
|------|--------|-------|
| Parser framework | [x] | src/core/sync/parsers.ts (22 tests) |
| AwesomeClaudePromptsParser | [x] | "Act as" format |
| FlowGPTParser | [x] | System Prompt format |
| PromptHeroParser | [x] | Image/text prompts |
| GenericMarkdownParser | [x] | Universal fallback |
| Custom parser registration | [x] | registerParser() |

### 3.3 Source Indexing

| Task | Status | Notes |
|------|--------|-------|
| Index schema | [x] | src/schemas/source-index.ts (25 tests) |
| IndexManager | [x] | src/core/index-manager.ts (26 tests) |
| Indexing module | [x] | src/core/sync/indexing.ts (9 tests) |
| Progress callback | [x] | buildSourceIndex() |
| Expiration check | [x] | Default 30 days |
| Session reminder | [x] | markAskedInSession() |
| Tool: `sources_index` | [x] | Build/update index |
| Unified search | [x] | roles_search covers both |

### 3.4 Community Features

| Task | Status | Notes |
|------|--------|-------|
| Export shareable format | [ ] | |
| Import shared roles | [ ] | |
| Curated role library | [x] | examples/roles/ |

### Phase 3 Completion Criteria

- [x] AI-assisted transformation
- [x] FlowGPT, PromptHero, Awesome Claude Prompts support
- [x] Transform preview
- [x] Source indexing
- [x] Unified search (imported + indexed)
- [x] Expiration reminders
- [ ] Easy role sharing/importing

## Phase 4: Community & Polish (Planned)

**Goal:** Community features and production readiness.

### 4.1 Community Features

| Task | Status | Notes |
|------|--------|-------|
| Export shareable format | [ ] | |
| Import shared roles | [ ] | |
| npm package publishing | [ ] | |

### 4.2 Advanced Features

| Task | Status | Notes |
|------|--------|-------|
| Usage statistics | [ ] | |
| Role rating/sorting | [ ] | |
| Role composition | [ ] | |
| Version history | [ ] | |

### Phase 4 Completion Criteria

- [ ] Published to npm
- [ ] Easy role sharing/importing
- [ ] Usage analytics

## Backlog

| Issue | Priority | Status | Notes |
|-------|----------|--------|-------|
| - | - | - | - |

## Changelog

| Date | Changes |
|------|---------|
| 2025-01-20 | Phase 3 core features complete (AI transformation, parsers, indexing) |
| 2025-01-18 | Phase 2 complete (sync engine, source management) |
| 2025-01-18 | Phase 1.1-1.3 complete (project setup, schemas, core engine) |
| 2025-01-18 | 140+ test cases passing |
| 2025-01-15 | Roadmap initialized |
