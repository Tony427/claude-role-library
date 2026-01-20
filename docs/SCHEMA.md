# Schema Specification

Data format definitions for roles, configuration, favorites, and sources.

## Role Schema

Each role is stored as an individual YAML file.

**Location:** `~/.config/claude-role-library/roles/{role-id}.yaml`

### Full Format

```yaml
schema_version: "1.0"

metadata:
  id: "senior-code-reviewer"              # Unique identifier (auto-generated, kebab-case)
  name: "Senior Code Reviewer"            # Display name
  original_name: "Senior Python Reviewer" # Original name from source
  description: "Expert Python reviewer focusing on quality and security"
  tags:
    - development
    - python
    - code-review
  category: "Development"
  created_at: "2025-01-15T10:30:00Z"
  updated_at: "2025-01-15T10:30:00Z"

source:
  type: "github"                          # manual | github | flowgpt | prompthero | url
  url: "https://github.com/user/repo/blob/main/prompts/reviewer.md"
  raw_url: "https://raw.githubusercontent.com/user/repo/main/prompts/reviewer.md"
  synced_at: "2025-01-15T10:30:00Z"
  source_hash: "sha256:abc123..."
  source_version: "commit:a1b2c3d"

prompt:
  role: |                                 # Required: Role definition
    You are a senior Python code reviewer with 10+ years of experience.

  context: |                              # Optional: Background context
    Focus on correctness, security, performance, and maintainability.

  constraints:                            # Optional: Response rules
    - Explain reasoning behind suggestions
    - Prioritize by severity (Critical > Major > Minor)
    - Provide code examples for fixes

  output_format: |                        # Optional: Expected format
    ## Summary
    ## Issues Found
    ## Recommendations

  examples:                               # Optional: Few-shot examples
    - user: "Review this code..."
      assistant: "## Summary\n..."
```

### Required Fields

| Field | Description |
|-------|-------------|
| `schema_version` | Schema version for migrations |
| `metadata.id` | Unique identifier |
| `metadata.name` | Display name |
| `prompt.role` | Role definition |

All other fields are optional with sensible defaults.

## Config Schema

**Location:** `~/.config/claude-role-library/config.yaml`

```yaml
schema_version: "1.0"

sync:
  mode: "manual"           # manual | auto
  check_interval: "24h"    # Auto mode only

display:
  default_limit: 20
  show_source: true

paths:
  roles_dir: null          # Default: ~/.config/claude-role-library/roles
  sources_file: null
```

## Favorites Schema

Two-tier favorites: global and project-level.

**Locations:**
- Global: `~/.config/claude-role-library/favorites.yaml`
- Project: `{project}/.claude-role-library/favorites.yaml`

```yaml
schema_version: "1.0"

roles:                     # Ordered list (first = highest priority)
  - "senior-code-reviewer"
  - "technical-writer"

last_used: "senior-code-reviewer"
```

### Priority Resolution

1. Project-level favorites display first
2. Global favorites as supplement
3. Duplicates shown once

## Sources Schema

**Location:** `~/.config/claude-role-library/sources.yaml`

```yaml
schema_version: "1.0"

sources:
  - id: "awesome-claude-prompts"
    name: "Awesome Claude Prompts"
    type: "github"
    url: "https://github.com/langgptai/awesome-claude-prompts"
    enabled: true
    added_at: "2025-01-15T10:30:00Z"
    options:
      branch: "main"
      path: "prompts/"
```

### Supported Source Types

| Type | Description | Auto-sync |
|------|-------------|-----------|
| `manual` | Manually added | No |
| `github` | GitHub repository | Yes |
| `url` | Single URL | Limited |
| `flowgpt` | FlowGPT | Yes |
| `prompthero` | PromptHero | Yes |

## Prompt Composition

When a role is applied, the system composes the prompt:

```
{prompt.role}

{prompt.context}

## Constraints
{prompt.constraints as list}

## Output Format
{prompt.output_format}
```

This composed content is provided to Claude via MCP Resource.

## Schema Migration

Version upgrades are handled automatically:

```typescript
function migrateRole(role: unknown, fromVersion: string): Role {
  if (fromVersion === "1.0" && CURRENT_VERSION === "1.1") {
    // Migration logic
  }
  return role as Role;
}
```

1. Define new schema version
2. Implement migration function
3. Auto-upgrade on read
4. Write using latest version
