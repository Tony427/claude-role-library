/**
 * MCP Prompt Handlers
 *
 * Contains prompt definitions and handlers for the Claude Role Library MCP server.
 */

import { roleManager } from '../core/role-manager.js';
import { favoriteManager } from '../core/favorite-manager.js';
import {
  smartParseContent,
  generateTransformDiff,
  generateTransformPrompt,
  analyzePromptStructure,
} from '../core/sync/transformer.js';
import { parseWithBestParser, getAvailableParsers } from '../core/sync/parsers.js';
import type { Prompt } from '@modelcontextprotocol/sdk/types.js';

/**
 * Prompt definitions
 */
export const prompts: Prompt[] = [
  {
    name: 'select-role',
    description: 'Interactively select a role to activate',
  },
  {
    name: 'transform-preview',
    description: 'Preview how a prompt will be transformed to our standard format',
    arguments: [
      {
        name: 'content',
        description: 'The raw prompt content to transform',
        required: true,
      },
      {
        name: 'source_url',
        description: 'Optional source URL for better parsing',
        required: false,
      },
    ],
  },
  {
    name: 'analyze-prompt',
    description: 'Analyze a prompt and get suggestions for improvement',
    arguments: [
      {
        name: 'content',
        description: 'The prompt content to analyze',
        required: true,
      },
    ],
  },
];

/**
 * Prompt message type
 */
export interface PromptMessage {
  role: 'user' | 'assistant';
  content: {
    type: 'text';
    text: string;
  };
}

/**
 * Prompt result type
 */
export interface PromptResult {
  messages: PromptMessage[];
}

/**
 * Handle select-role prompt
 */
async function handleSelectRole(): Promise<PromptResult> {
  const roles = await roleManager.getAll();
  const favorites = await favoriteManager.getMerged();

  let roleList = '';

  if (favorites.length > 0) {
    roleList += '⭐ Favorites:\n';
    for (const id of favorites) {
      const role = roles.find(r => r.metadata.id === id);
      if (role) {
        roleList += `  - ${role.metadata.id}: ${role.metadata.name}\n`;
      }
    }
    roleList += '\n';
  }

  roleList += 'All Roles:\n';
  for (const role of roles) {
    const isFav = favorites.includes(role.metadata.id);
    roleList += `  ${isFav ? '⭐' : '-'} ${role.metadata.id}: ${role.metadata.name}`;
    if (role.metadata.description) {
      roleList += ` - ${role.metadata.description}`;
    }
    roleList += '\n';
  }

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: `Please help me select a role from the following list:\n\n${roleList}\n\nWhich role would you like to use? You can use the roles_use tool to activate it.`,
        },
      },
    ],
  };
}

/**
 * Handle transform-preview prompt
 */
async function handleTransformPreview(args: Record<string, unknown> | undefined): Promise<PromptResult> {
  const content = String(args?.content || '');
  const sourceUrl = args?.source_url as string | undefined;

  if (!content) {
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: 'Please provide the prompt content you want to transform.',
          },
        },
      ],
    };
  }

  // Use smart parser to transform
  const parserResult = parseWithBestParser(sourceUrl || '', content);

  let preview = '# Transformation Preview\n\n';
  preview += `**Parser Used:** ${parserResult.metadata.sourceType} (${parserResult.metadata.parseMethod})\n\n`;

  if (parserResult.success && parserResult.content) {
    preview += generateTransformDiff(content, parserResult.content);
    preview += '\n\n---\n\n';
    preview += '**Would you like to import this role?**\n';
    preview += 'If yes, use the `roles_import` tool or `roles_add` tool to create it.\n';
    preview += 'You can modify any fields before importing.';
  } else {
    preview += '⚠️ Could not automatically parse this content.\n\n';
    preview += 'The AI transformation prompt below can help convert it:\n\n';
    preview += '```\n' + generateTransformPrompt(content) + '\n```\n\n';
    preview += 'After I transform it, you can use `roles_add` to create the role.';
  }

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: preview,
        },
      },
    ],
  };
}

/**
 * Handle analyze-prompt prompt
 */
async function handleAnalyzePrompt(args: Record<string, unknown> | undefined): Promise<PromptResult> {
  const content = String(args?.content || '');

  if (!content) {
    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: 'Please provide the prompt content you want to analyze.',
          },
        },
      ],
    };
  }

  const analysis = analyzePromptStructure(content);
  const smartResult = smartParseContent(content);

  let report = '# Prompt Analysis Report\n\n';

  report += '## Structure Detection\n';
  report += `- Role Definition: ${analysis.hasRole ? '✅ Found' : '❌ Not found'}\n`;
  report += `- Context/Background: ${analysis.hasContext ? '✅ Found' : '⚪ Not found'}\n`;
  report += `- Constraints/Rules: ${analysis.hasConstraints ? '✅ Found' : '⚪ Not found'}\n`;
  report += `- Output Format: ${analysis.hasOutputFormat ? '✅ Found' : '⚪ Not found'}\n`;
  report += `- Examples: ${analysis.hasExamples ? '✅ Found' : '⚪ Not found'}\n`;
  report += `\n**Complexity:** ${analysis.complexity}\n`;
  report += `**Confidence:** ${smartResult.confidence}\n\n`;

  if (analysis.suggestedTags.length > 0) {
    report += '## Suggested Tags\n';
    report += analysis.suggestedTags.map(t => `\`${t}\``).join(', ') + '\n\n';
  }

  if (analysis.suggestedCategory) {
    report += `## Suggested Category\n${analysis.suggestedCategory}\n\n`;
  }

  if (smartResult.suggestions.length > 0) {
    report += '## Improvement Suggestions\n';
    for (const suggestion of smartResult.suggestions) {
      report += `- ${suggestion}\n`;
    }
    report += '\n';
  }

  report += '## Available Parsers\n';
  const parsers = getAvailableParsers();
  for (const parser of parsers) {
    report += `- ${parser.name}\n`;
  }

  return {
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: report,
        },
      },
    ],
  };
}

/**
 * Get prompt content
 */
export async function getPrompt(name: string, args: Record<string, unknown> | undefined): Promise<PromptResult> {
  switch (name) {
    case 'select-role':
      return handleSelectRole();
    case 'transform-preview':
      return handleTransformPreview(args);
    case 'analyze-prompt':
      return handleAnalyzePrompt(args);
    default:
      throw new Error(`Unknown prompt: ${name}`);
  }
}
