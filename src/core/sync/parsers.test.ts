import { describe, it, expect } from 'bun:test';
import {
  AwesomeClaudePromptsParser,
  FlowGPTParser,
  PromptHeroParser,
  GenericMarkdownParser,
  findParser,
  parseWithBestParser,
  getAvailableParsers,
} from './parsers.js';

describe('Source Parsers', () => {
  describe('AwesomeClaudePromptsParser', () => {
    const parser = new AwesomeClaudePromptsParser();

    it('should recognize awesome-claude-prompts URLs', () => {
      expect(parser.canParse('https://github.com/langgptai/awesome-claude-prompts/blob/main/prompts/test.md', '')).toBe(true);
    });

    it('should recognize "Act as" content pattern', () => {
      expect(parser.canParse('', '## Act as a Python Expert')).toBe(true);
    });

    it('should parse standard format with blockquote', () => {
      const content = `## Act as a Linux Terminal

Contributed by: [@user](https://github.com/user)

> I want you to act as a linux terminal. I will type commands and you will reply with what the terminal should show.
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.name).toBe('a Linux Terminal');
      expect(result.content?.role).toContain('linux terminal');
    });

    it('should handle content without blockquote', () => {
      const content = `# Code Reviewer

You are a senior code reviewer who provides detailed feedback.
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.name).toBe('Code Reviewer');
    });
  });

  describe('FlowGPTParser', () => {
    const parser = new FlowGPTParser();

    it('should recognize flowgpt URLs', () => {
      expect(parser.canParse('https://flowgpt.com/prompt/abc123', '')).toBe(true);
    });

    it('should recognize FlowGPT content patterns', () => {
      expect(parser.canParse('', 'System Prompt:\nYou are a helpful assistant.')).toBe(true);
    });

    it('should parse structured FlowGPT format', () => {
      const content = `# ChatGPT Helper

**Name:** ChatGPT Helper
**Description:** A helpful assistant for various tasks
**Tags:** assistant, helper, general

**System Prompt:**
You are a helpful AI assistant that can help with various tasks.
Be friendly and concise.

**Welcome Message:**
Hello! How can I help you today?
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.name).toBe('ChatGPT Helper');
      expect(result.content?.description).toBe('A helpful assistant for various tasks');
      expect(result.content?.tags).toContain('assistant');
      expect(result.content?.role).toContain('helpful AI assistant');
      expect(result.content?.context).toContain('Welcome Message');
    });

    it('should fallback to smart parsing for unstructured content', () => {
      const content = `You are a Python expert who helps with coding questions.`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.metadata.parseMethod).toBe('smart-fallback');
    });
  });

  describe('PromptHeroParser', () => {
    const parser = new PromptHeroParser();

    it('should recognize prompthero URLs', () => {
      expect(parser.canParse('https://prompthero.com/prompt/abc123', '')).toBe(true);
    });

    it('should recognize PromptHero content patterns', () => {
      const content = 'Prompt: A beautiful landscape\nNegative Prompt: blurry';
      expect(parser.canParse('', content)).toBe(true);
    });

    it('should parse image generation prompt', () => {
      const content = `# Fantasy Landscape

**Prompt:** A beautiful fantasy landscape with mountains and rivers, detailed, 8k, artstation

**Negative Prompt:** blurry, low quality, watermark

**Model:** Stable Diffusion XL
**Tags:** landscape, fantasy, nature
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.name).toBe('Fantasy Landscape');
      expect(result.content?.role).toContain('fantasy landscape');
      expect(result.content?.tags).toContain('image-generation');
      expect(result.content?.constraints).toBeDefined();
      expect(result.content?.constraints?.[0]).toContain('Avoid');
    });

    it('should handle text-based prompts', () => {
      const content = `**Prompt:** You are a creative writing assistant.

**Tags:** writing, creative, assistant
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.role).toContain('creative writing');
    });
  });

  describe('GenericMarkdownParser', () => {
    const parser = new GenericMarkdownParser();

    it('should accept markdown content', () => {
      expect(parser.canParse('', '# Title\n\nContent here')).toBe(true);
    });

    it('should accept content with code blocks', () => {
      expect(parser.canParse('', '```python\nprint("hello")\n```')).toBe(true);
    });

    it('should parse generic markdown', () => {
      const content = `# Expert Code Reviewer

You are a senior code reviewer with 10 years of experience.

## Guidelines
- Be thorough
- Be constructive
`;
      
      const result = parser.parse(content);
      expect(result.success).toBe(true);
      expect(result.content?.name).toBe('Expert Code Reviewer');
    });
  });

  describe('findParser', () => {
    it('should find AwesomeClaudePromptsParser for matching URL', () => {
      const parser = findParser(
        'https://github.com/langgptai/awesome-claude-prompts/blob/main/test.md',
        ''
      );
      expect(parser?.name).toBe('awesome-claude-prompts');
    });

    it('should find FlowGPTParser for flowgpt URL', () => {
      const parser = findParser('https://flowgpt.com/prompt/123', '');
      expect(parser?.name).toBe('flowgpt');
    });

    it('should find PromptHeroParser for prompthero URL', () => {
      const parser = findParser('https://prompthero.com/prompt/123', '');
      expect(parser?.name).toBe('prompthero');
    });

    it('should fallback to generic for unknown sources', () => {
      const parser = findParser('https://example.com/prompt.md', '# A Title\n\nSome content');
      expect(parser?.name).toBe('generic-markdown');
    });
  });

  describe('parseWithBestParser', () => {
    it('should parse with matching parser', () => {
      const content = `## Act as a Python Expert

> You are a Python expert who helps developers write better code.
`;
      
      const result = parseWithBestParser(
        'https://github.com/langgptai/awesome-claude-prompts/test.md',
        content
      );
      
      expect(result.success).toBe(true);
      expect(result.metadata.sourceType).toBe('awesome-claude-prompts');
    });

    it('should fallback to generic parser', () => {
      const content = `# Simple Role

You are a helpful assistant.
`;
      
      const result = parseWithBestParser('https://example.com/role.md', content);
      expect(result.success).toBe(true);
      expect(result.metadata.sourceType).toBe('generic');
    });
  });

  describe('getAvailableParsers', () => {
    it('should return all parsers', () => {
      const parsers = getAvailableParsers();
      expect(parsers.length).toBeGreaterThanOrEqual(4);
      
      const names = parsers.map(p => p.name);
      expect(names).toContain('awesome-claude-prompts');
      expect(names).toContain('flowgpt');
      expect(names).toContain('prompthero');
      expect(names).toContain('generic-markdown');
    });
  });
});
