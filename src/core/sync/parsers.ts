/**
 * Source-specific parsers for different prompt repositories
 */

import type { ParsedPromptContent } from './sync-engine.js';
import { smartParseContent, analyzePromptStructure } from './transformer.js';

/**
 * Parser result with source-specific metadata
 */
export interface ParserResult {
  success: boolean;
  content: ParsedPromptContent | null;
  metadata: {
    sourceType: string;
    originalFormat: string;
    parseMethod: string;
  };
  error?: string;
}

/**
 * Base parser interface
 */
export interface SourceParser {
  name: string;
  canParse(url: string, content: string): boolean;
  parse(content: string, url?: string): ParserResult;
}

/**
 * Awesome Claude Prompts (GitHub) Parser
 * Format: Markdown files with specific structure
 */
export class AwesomeClaudePromptsParser implements SourceParser {
  name = 'awesome-claude-prompts';

  canParse(url: string, content: string): boolean {
    // Check URL pattern
    if (url.includes('awesome-claude-prompts') || url.includes('langgptai')) {
      return true;
    }
    
    // Check content patterns specific to this repo
    if (content.includes('## Act as') || content.includes('### Act as')) {
      return true;
    }
    
    return false;
  }

  parse(content: string, url?: string): ParserResult {
    try {
      const lines = content.split('\n');
      let name: string | undefined;
      let description: string | undefined;
      const tags: string[] = [];
      let role = '';
      let inPrompt = false;
      let inContributedBy = false;

      for (const line of lines) {
        const trimmed = line.trim();

        // Extract title from "## Act as X" or "# X"
        if (trimmed.startsWith('## Act as ')) {
          name = trimmed.slice(10).trim();
          inPrompt = true;
          continue;
        }
        if (trimmed.startsWith('# ')) {
          name = trimmed.slice(2).trim();
          continue;
        }

        // Skip contributor info
        if (trimmed.startsWith('Contributed by:') || trimmed.startsWith('> Contributed by')) {
          inContributedBy = true;
          continue;
        }
        if (inContributedBy && trimmed.startsWith('>')) {
          continue;
        }
        inContributedBy = false;

        // Extract the prompt content (usually in blockquotes)
        if (trimmed.startsWith('> ') && inPrompt) {
          role += trimmed.slice(2) + '\n';
          continue;
        }

        // Regular content after title
        if (inPrompt && trimmed && !trimmed.startsWith('#')) {
          if (!role && !trimmed.startsWith('>')) {
            description = trimmed;
          } else if (!trimmed.startsWith('>')) {
            role += trimmed + '\n';
          }
        }
      }

      // If no blockquote, use smart parser
      if (!role.trim()) {
        const smartResult = smartParseContent(content);
        if (smartResult.parsed) {
          return {
            success: true,
            content: {
              ...smartResult.parsed,
              name: name || smartResult.parsed.name,
            },
            metadata: {
              sourceType: 'awesome-claude-prompts',
              originalFormat: 'markdown',
              parseMethod: 'smart-fallback',
            },
          };
        }
      }

      // Extract tags from content
      const analysis = analyzePromptStructure(role || content);
      
      return {
        success: true,
        content: {
          name,
          description,
          tags: analysis.suggestedTags,
          category: analysis.suggestedCategory ?? undefined,
          role: role.trim() || content,
        },
        metadata: {
          sourceType: 'awesome-claude-prompts',
          originalFormat: 'markdown',
          parseMethod: 'structured',
        },
      };
    } catch (error) {
      return {
        success: false,
        content: null,
        metadata: {
          sourceType: 'awesome-claude-prompts',
          originalFormat: 'markdown',
          parseMethod: 'failed',
        },
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

/**
 * FlowGPT Parser
 * Handles prompts from FlowGPT's format
 */
export class FlowGPTParser implements SourceParser {
  name = 'flowgpt';

  canParse(url: string, content: string): boolean {
    if (url.includes('flowgpt.com')) {
      return true;
    }
    
    // FlowGPT content often has these patterns
    if (content.includes('Welcome Message:') || content.includes('System Prompt:')) {
      return true;
    }
    
    return false;
  }

  parse(content: string, url?: string): ParserResult {
    try {
      let name: string | undefined;
      let description: string | undefined;
      let role = '';
      let welcomeMessage: string | undefined;
      const tags: string[] = [];

      const lines = content.split('\n');
      let currentSection = '';

      for (const line of lines) {
        const trimmed = line.trim();

        // Detect sections
        if (trimmed === 'System Prompt:' || trimmed === '**System Prompt:**') {
          currentSection = 'system';
          continue;
        }
        if (trimmed === 'Welcome Message:' || trimmed === '**Welcome Message:**') {
          currentSection = 'welcome';
          continue;
        }
        if (trimmed.startsWith('Tags:') || trimmed.startsWith('**Tags:**')) {
          const tagStr = trimmed.replace(/^\*?\*?Tags:\*?\*?\s*/, '');
          tags.push(...tagStr.split(',').map(t => t.trim().toLowerCase()).filter(Boolean));
          continue;
        }
        if (trimmed.startsWith('Name:') || trimmed.startsWith('**Name:**')) {
          name = trimmed.replace(/^\*?\*?Name:\*?\*?\s*/, '');
          continue;
        }
        if (trimmed.startsWith('Description:') || trimmed.startsWith('**Description:**')) {
          description = trimmed.replace(/^\*?\*?Description:\*?\*?\s*/, '');
          continue;
        }

        // Extract title from heading
        if (trimmed.startsWith('# ') && !name) {
          name = trimmed.slice(2).trim();
          continue;
        }

        // Collect content by section
        if (currentSection === 'system' && trimmed) {
          role += line + '\n';
        } else if (currentSection === 'welcome' && trimmed) {
          welcomeMessage = (welcomeMessage || '') + line + '\n';
        }
      }

      // If no structured sections found, use smart parser
      if (!role.trim()) {
        const smartResult = smartParseContent(content);
        if (smartResult.parsed) {
          return {
            success: true,
            content: {
              ...smartResult.parsed,
              name: name || smartResult.parsed.name,
            },
            metadata: {
              sourceType: 'flowgpt',
              originalFormat: 'unstructured',
              parseMethod: 'smart-fallback',
            },
          };
        }
      }

      // Build context from welcome message
      let context: string | undefined;
      if (welcomeMessage) {
        context = `Welcome Message:\n${welcomeMessage.trim()}`;
      }

      const analysis = analyzePromptStructure(role || content);

      return {
        success: true,
        content: {
          name,
          description,
          tags: tags.length > 0 ? tags : analysis.suggestedTags,
          category: analysis.suggestedCategory ?? undefined,
          role: role.trim() || content,
          context,
        },
        metadata: {
          sourceType: 'flowgpt',
          originalFormat: role.trim() ? 'structured' : 'unstructured',
          parseMethod: role.trim() ? 'structured' : 'smart-fallback',
        },
      };
    } catch (error) {
      return {
        success: false,
        content: null,
        metadata: {
          sourceType: 'flowgpt',
          originalFormat: 'unknown',
          parseMethod: 'failed',
        },
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

/**
 * PromptHero Parser
 * Handles prompts from PromptHero's format
 */
export class PromptHeroParser implements SourceParser {
  name = 'prompthero';

  canParse(url: string, content: string): boolean {
    if (url.includes('prompthero.com')) {
      return true;
    }
    
    // PromptHero often has image generation prompts with these patterns
    if (content.includes('Prompt:') && (
      content.includes('Negative Prompt:') ||
      content.includes('Model:') ||
      content.includes('Steps:')
    )) {
      return true;
    }
    
    return false;
  }

  parse(content: string, url?: string): ParserResult {
    try {
      let name: string | undefined;
      let description: string | undefined;
      let prompt = '';
      let negativePrompt: string | undefined;
      const tags: string[] = [];
      const constraints: string[] = [];

      const lines = content.split('\n');
      let currentSection = '';

      for (const line of lines) {
        const trimmed = line.trim();

        // Extract structured fields
        if (trimmed.startsWith('Prompt:') || trimmed.startsWith('**Prompt:**')) {
          prompt = trimmed.replace(/^\*?\*?Prompt:\*?\*?\s*/, '');
          currentSection = 'prompt';
          continue;
        }
        if (trimmed.startsWith('Negative Prompt:') || trimmed.startsWith('**Negative Prompt:**')) {
          negativePrompt = trimmed.replace(/^\*?\*?Negative Prompt:\*?\*?\s*/, '');
          currentSection = 'negative';
          continue;
        }
        if (trimmed.startsWith('Model:') || trimmed.startsWith('**Model:**')) {
          const model = trimmed.replace(/^\*?\*?Model:\*?\*?\s*/, '');
          tags.push(`model:${model.toLowerCase().replace(/\s+/g, '-')}`);
          continue;
        }
        if (trimmed.startsWith('Tags:') || trimmed.startsWith('**Tags:**')) {
          const tagStr = trimmed.replace(/^\*?\*?Tags:\*?\*?\s*/, '');
          tags.push(...tagStr.split(',').map(t => t.trim().toLowerCase()).filter(Boolean));
          continue;
        }

        // Extract title
        if (trimmed.startsWith('# ') && !name) {
          name = trimmed.slice(2).trim();
          continue;
        }

        // Continue collecting multi-line content
        if (currentSection === 'prompt' && trimmed && !trimmed.includes(':')) {
          prompt += ' ' + trimmed;
        } else if (currentSection === 'negative' && trimmed && !trimmed.includes(':')) {
          negativePrompt = (negativePrompt || '') + ' ' + trimmed;
        }
      }

      // If no prompt found, use smart parser
      if (!prompt.trim()) {
        const smartResult = smartParseContent(content);
        if (smartResult.parsed) {
          return {
            success: true,
            content: smartResult.parsed,
            metadata: {
              sourceType: 'prompthero',
              originalFormat: 'unstructured',
              parseMethod: 'smart-fallback',
            },
          };
        }
      }

      // Add negative prompt as constraint
      if (negativePrompt) {
        constraints.push(`Avoid: ${negativePrompt.trim()}`);
      }

      // Determine if this is an image or text prompt
      const isImagePrompt = tags.some(t => 
        t.includes('stable-diffusion') || 
        t.includes('midjourney') ||
        t.includes('dall-e') ||
        t.includes('model:')
      );

      if (isImagePrompt) {
        tags.push('image-generation');
      }

      const analysis = analyzePromptStructure(prompt || content);

      return {
        success: true,
        content: {
          name,
          description,
          tags: tags.length > 0 ? [...new Set(tags)] : analysis.suggestedTags,
          category: isImagePrompt ? 'Image Generation' : analysis.suggestedCategory ?? undefined,
          role: prompt.trim() || content,
          constraints: constraints.length > 0 ? constraints : undefined,
        },
        metadata: {
          sourceType: 'prompthero',
          originalFormat: prompt.trim() ? 'structured' : 'unstructured',
          parseMethod: prompt.trim() ? 'structured' : 'smart-fallback',
        },
      };
    } catch (error) {
      return {
        success: false,
        content: null,
        metadata: {
          sourceType: 'prompthero',
          originalFormat: 'unknown',
          parseMethod: 'failed',
        },
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }
}

/**
 * Generic Markdown Parser
 * Fallback for any markdown content
 */
export class GenericMarkdownParser implements SourceParser {
  name = 'generic-markdown';

  canParse(url: string, content: string): boolean {
    // Accept any markdown-like content
    return content.includes('#') || content.includes('```') || content.length > 50;
  }

  parse(content: string, url?: string): ParserResult {
    const result = smartParseContent(content);
    
    return {
      success: result.success,
      content: result.parsed,
      metadata: {
        sourceType: 'generic',
        originalFormat: 'markdown',
        parseMethod: 'smart',
      },
      error: result.error,
    };
  }
}

/**
 * Parser registry
 */
const parsers: SourceParser[] = [
  new AwesomeClaudePromptsParser(),
  new FlowGPTParser(),
  new PromptHeroParser(),
  new GenericMarkdownParser(), // Fallback
];

/**
 * Find the best parser for given content
 */
export function findParser(url: string, content: string): SourceParser | null {
  for (const parser of parsers) {
    if (parser.canParse(url, content)) {
      return parser;
    }
  }
  return null;
}

/**
 * Parse content using the best available parser
 */
export function parseWithBestParser(url: string, content: string): ParserResult {
  const parser = findParser(url, content);
  
  if (!parser) {
    return {
      success: false,
      content: null,
      metadata: {
        sourceType: 'unknown',
        originalFormat: 'unknown',
        parseMethod: 'none',
      },
      error: 'No suitable parser found',
    };
  }
  
  return parser.parse(content, url);
}

/**
 * Get all available parsers
 */
export function getAvailableParsers(): SourceParser[] {
  return [...parsers];
}

/**
 * Register a custom parser
 */
export function registerParser(parser: SourceParser): void {
  // Insert before generic fallback
  parsers.splice(parsers.length - 1, 0, parser);
}
