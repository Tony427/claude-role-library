import { describe, it, expect } from 'bun:test';
import {
  analyzePromptStructure,
  generateTransformPrompt,
  parseAIResponse,
  smartParseContent,
  generateTransformDiff,
  TRANSFORM_PROMPT_TEMPLATE,
} from './transformer.js';

describe('Transformer', () => {
  describe('analyzePromptStructure', () => {
    it('should detect role patterns', () => {
      const content = 'You are a senior software engineer with expertise in Python.';
      const result = analyzePromptStructure(content);
      expect(result.hasRole).toBe(true);
    });

    it('should detect "act as" pattern', () => {
      const content = 'Act as a professional code reviewer.';
      const result = analyzePromptStructure(content);
      expect(result.hasRole).toBe(true);
    });

    it('should detect constraint patterns', () => {
      const content = 'You must always provide examples. Never use jargon.';
      const result = analyzePromptStructure(content);
      expect(result.hasConstraints).toBe(true);
    });

    it('should detect output format patterns', () => {
      const content = 'Format your response as a JSON object.';
      const result = analyzePromptStructure(content);
      expect(result.hasOutputFormat).toBe(true);
    });

    it('should detect context patterns', () => {
      const content = 'Given the following context: The user is building a web app.';
      const result = analyzePromptStructure(content);
      expect(result.hasContext).toBe(true);
    });

    it('should detect examples', () => {
      const content = 'For example, if the user asks about sorting, explain quicksort.';
      const result = analyzePromptStructure(content);
      expect(result.hasExamples).toBe(true);
    });

    it('should suggest development tags for code-related content', () => {
      const content = 'You are a Python developer who reviews code for bugs.';
      const result = analyzePromptStructure(content);
      expect(result.suggestedTags).toContain('development');
    });

    it('should suggest writing tags for writing-related content', () => {
      const content = 'You are a content writer who creates blog posts.';
      const result = analyzePromptStructure(content);
      expect(result.suggestedTags).toContain('writing');
    });

    it('should suggest category based on tags', () => {
      const content = 'You are a senior JavaScript developer.';
      const result = analyzePromptStructure(content);
      expect(result.suggestedCategory).toBe('Development');
    });

    it('should detect complexity - simple', () => {
      const content = 'You are a helpful assistant.';
      const result = analyzePromptStructure(content);
      expect(result.complexity).toBe('simple');
    });

    it('should detect complexity - moderate', () => {
      const content = Array(20).fill('You are a helpful assistant who provides detailed answers.').join('\n');
      const result = analyzePromptStructure(content);
      expect(['moderate', 'complex']).toContain(result.complexity);
    });
  });

  describe('generateTransformPrompt', () => {
    it('should include content in template', () => {
      const content = 'Test content here';
      const result = generateTransformPrompt(content);
      expect(result).toContain(content);
      expect(result).toContain('<original_content>');
    });

    it('should include JSON structure in template', () => {
      expect(TRANSFORM_PROMPT_TEMPLATE).toContain('"name"');
      expect(TRANSFORM_PROMPT_TEMPLATE).toContain('"role"');
      expect(TRANSFORM_PROMPT_TEMPLATE).toContain('"constraints"');
    });
  });

  describe('parseAIResponse', () => {
    it('should parse valid JSON response', () => {
      const response = JSON.stringify({
        name: 'Code Reviewer',
        description: 'Reviews code for bugs',
        tags: ['development', 'review'],
        category: 'Development',
        role: 'You are a code reviewer.',
        context: null,
        constraints: ['Be thorough'],
        output_format: null,
      });
      
      const result = parseAIResponse(response);
      expect(result).not.toBeNull();
      expect(result?.name).toBe('Code Reviewer');
      expect(result?.role).toBe('You are a code reviewer.');
    });

    it('should parse JSON in markdown code block', () => {
      const response = '```json\n{"role": "You are a helper."}\n```';
      const result = parseAIResponse(response);
      expect(result).not.toBeNull();
      expect(result?.role).toBe('You are a helper.');
    });

    it('should return null for invalid JSON', () => {
      const result = parseAIResponse('not valid json');
      expect(result).toBeNull();
    });

    it('should return null if role is missing', () => {
      const response = JSON.stringify({ name: 'Test' });
      const result = parseAIResponse(response);
      expect(result).toBeNull();
    });
  });

  describe('smartParseContent', () => {
    it('should detect YAML content', () => {
      const content = 'name: Test Role\nrole: You are a test.';
      const result = smartParseContent(content);
      expect(result.suggestions).toContain('Content appears to be YAML - use YAML parser');
    });

    it('should extract title from markdown heading', () => {
      const content = '# Expert Code Reviewer\n\nYou are an expert at reviewing code.';
      const result = smartParseContent(content);
      expect(result.parsed?.name).toBe('Expert Code Reviewer');
    });

    it('should extract constraints section', () => {
      const content = `# Test Role

You are a test assistant.

## Constraints
- Always be helpful
- Never be rude
`;
      const result = smartParseContent(content);
      expect(result.parsed?.constraints).toContain('Always be helpful');
    });

    it('should extract inline constraints', () => {
      const content = 'You are a helper. You must always explain your reasoning. You should never give up.';
      const result = smartParseContent(content);
      expect(result.parsed?.constraints).toBeDefined();
      expect(result.parsed?.constraints?.length).toBeGreaterThan(0);
    });

    it('should set confidence high when role and constraints present', () => {
      const content = `You are a senior developer. 
      
## Rules
- Always explain code
- Never skip error handling`;
      
      const result = smartParseContent(content);
      expect(['high', 'medium']).toContain(result.confidence);
    });

    it('should set confidence low for minimal content', () => {
      const content = 'Help me.';
      const result = smartParseContent(content);
      expect(result.confidence).toBe('low');
    });

    it('should suggest improvements', () => {
      const content = 'Be helpful.';
      const result = smartParseContent(content);
      expect(result.suggestions.length).toBeGreaterThan(0);
    });

    it('should suggest tags based on content', () => {
      const content = 'You are a Python developer who specializes in data analysis.';
      const result = smartParseContent(content);
      expect(result.parsed?.tags).toContain('development');
    });
  });

  describe('generateTransformDiff', () => {
    it('should generate readable diff', () => {
      const original = 'You are a code reviewer.';
      const transformed = {
        name: 'Code Reviewer',
        description: 'Reviews code for quality',
        tags: ['development', 'review'],
        category: 'Development',
        role: 'You are a code reviewer.',
        constraints: ['Be thorough', 'Be kind'],
      };
      
      const diff = generateTransformDiff(original, transformed);
      expect(diff).toContain('Code Reviewer');
      expect(diff).toContain('Development');
      expect(diff).toContain('Be thorough');
    });

    it('should truncate long content', () => {
      const original = 'Test';
      const transformed = {
        role: 'A'.repeat(1000),
      };
      
      const diff = generateTransformDiff(original, transformed);
      expect(diff).toContain('...');
      expect(diff.length).toBeLessThan(2000);
    });

    it('should handle minimal transformed content', () => {
      const original = 'Test';
      const transformed = {
        role: 'Simple role',
      };
      
      const diff = generateTransformDiff(original, transformed);
      expect(diff).toContain('Simple role');
    });
  });
});
