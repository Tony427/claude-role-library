import type { ParsedPromptContent } from './sync-engine.js';

/**
 * Result of AI-assisted transformation
 */
export interface TransformRequest {
  originalContent: string;
  sourceUrl: string;
  sourceType: string;
  suggestedTransform: ParsedPromptContent;
}

/**
 * Build a prompt for AI-assisted transformation
 * This will be used via MCP Prompt to let Claude help transform the content
 */
export function buildTransformPrompt(
  originalContent: string,
  sourceUrl: string,
  sourceType: string
): string {
  return `I need help converting this prompt content into a structured role format.

## Source Information
- **URL**: ${sourceUrl}
- **Type**: ${sourceType}

## Original Content
\`\`\`
${originalContent}
\`\`\`

## Target Format
Please extract and structure the content into these fields:

1. **name**: A clear, descriptive name for this role
2. **description**: A brief description (1-2 sentences)
3. **tags**: Relevant tags for categorization (e.g., development, writing, analysis)
4. **category**: Main category (e.g., 開發, 寫作, 分析, 商業)
5. **role**: The main role definition prompt (the "You are..." part)
6. **context**: Any additional context or background information
7. **constraints**: List of rules or constraints the AI should follow
8. **output_format**: Expected output format if specified

Please provide your suggested transformation in YAML format like this:

\`\`\`yaml
name: "Role Name"
description: "Brief description"
tags:
  - tag1
  - tag2
category: "Category"
role: |
  The main role prompt...
context: |
  Additional context...
constraints:
  - Constraint 1
  - Constraint 2
output_format: |
  Expected format...
\`\`\`

After providing the YAML, ask me if I want to:
1. Accept this transformation
2. Modify something
3. Cancel the import`;
}

/**
 * Build a confirmation prompt for sync updates
 */
export function buildSyncConfirmPrompt(
  roleId: string,
  roleName: string,
  changes: {
    field: string;
    oldValue?: string;
    newValue?: string;
  }[]
): string {
  let prompt = `## Sync Update Available

Role **"${roleName}"** (ID: \`${roleId}\`) has updates from its source.

### Changes Detected

`;

  for (const change of changes) {
    prompt += `#### ${change.field}\n`;
    if (change.oldValue) {
      prompt += `**Before:**\n\`\`\`\n${truncate(change.oldValue, 200)}\n\`\`\`\n\n`;
    }
    if (change.newValue) {
      prompt += `**After:**\n\`\`\`\n${truncate(change.newValue, 200)}\n\`\`\`\n\n`;
    }
  }

  prompt += `
### Actions

Would you like to:
1. **Accept** - Apply these changes
2. **Skip** - Keep the current version
3. **View Full Diff** - See complete changes before deciding

Please let me know your choice, and I'll use the appropriate tool to proceed.`;

  return prompt;
}

/**
 * Truncate text with ellipsis
 */
function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength) + '...';
}

/**
 * Compare two role prompts and return the differences
 */
export function compareRolePrompts(
  oldPrompt: ParsedPromptContent,
  newPrompt: ParsedPromptContent
): { field: string; oldValue?: string; newValue?: string }[] {
  const changes: { field: string; oldValue?: string; newValue?: string }[] = [];

  if (oldPrompt.name !== newPrompt.name) {
    changes.push({ field: 'Name', oldValue: oldPrompt.name, newValue: newPrompt.name });
  }

  if (oldPrompt.description !== newPrompt.description) {
    changes.push({ field: 'Description', oldValue: oldPrompt.description, newValue: newPrompt.description });
  }

  if (oldPrompt.role !== newPrompt.role) {
    changes.push({ field: 'Role Prompt', oldValue: oldPrompt.role, newValue: newPrompt.role });
  }

  if (oldPrompt.context !== newPrompt.context) {
    changes.push({ field: 'Context', oldValue: oldPrompt.context, newValue: newPrompt.context });
  }

  const oldConstraints = oldPrompt.constraints?.join('\n') ?? '';
  const newConstraints = newPrompt.constraints?.join('\n') ?? '';
  if (oldConstraints !== newConstraints) {
    changes.push({ field: 'Constraints', oldValue: oldConstraints, newValue: newConstraints });
  }

  if (oldPrompt.output_format !== newPrompt.output_format) {
    changes.push({ field: 'Output Format', oldValue: oldPrompt.output_format, newValue: newPrompt.output_format });
  }

  return changes;
}

/**
 * Parse YAML from AI response
 * Extracts YAML block from markdown code fence
 */
export function parseYamlFromResponse(response: string): string | null {
  // Try to extract YAML from code fence
  const yamlMatch = response.match(/```ya?ml\n([\s\S]*?)\n```/);
  if (yamlMatch) {
    return yamlMatch[1].trim();
  }

  // Try to find YAML-like content
  const lines = response.split('\n');
  const yamlStartIndex = lines.findIndex(line => 
    line.startsWith('name:') || 
    line.startsWith('role:') ||
    line.startsWith('description:')
  );

  if (yamlStartIndex !== -1) {
    // Find the end of YAML content
    let yamlEndIndex = lines.length;
    for (let i = yamlStartIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      // Stop at empty line followed by non-YAML content
      if (line === '' && i + 1 < lines.length && !lines[i + 1].match(/^[\s-]/)) {
        yamlEndIndex = i;
        break;
      }
    }
    return lines.slice(yamlStartIndex, yamlEndIndex).join('\n').trim();
  }

  return null;
}
