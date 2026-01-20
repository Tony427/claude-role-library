import { describe, it, expect } from 'bun:test';
import { prompts, getPrompt } from './prompts.js';

describe('Prompts', () => {
  describe('prompts array', () => {
    it('should contain expected prompts', () => {
      const names = prompts.map(p => p.name);
      expect(names).toContain('select-role');
      expect(names).toContain('transform-preview');
      expect(names).toContain('analyze-prompt');
    });

    it('should have valid prompt structure', () => {
      for (const prompt of prompts) {
        expect(prompt.name).toBeDefined();
        expect(typeof prompt.name).toBe('string');
        expect(prompt.description).toBeDefined();
        expect(typeof prompt.description).toBe('string');
      }
    });

    it('transform-preview should have content argument', () => {
      const transformPrompt = prompts.find(p => p.name === 'transform-preview');
      expect(transformPrompt?.arguments).toBeDefined();
      const contentArg = transformPrompt?.arguments?.find(a => a.name === 'content');
      expect(contentArg).toBeDefined();
      expect(contentArg?.required).toBe(true);
    });

    it('analyze-prompt should have content argument', () => {
      const analyzePrompt = prompts.find(p => p.name === 'analyze-prompt');
      expect(analyzePrompt?.arguments).toBeDefined();
      const contentArg = analyzePrompt?.arguments?.find(a => a.name === 'content');
      expect(contentArg).toBeDefined();
      expect(contentArg?.required).toBe(true);
    });
  });

  describe('getPrompt', () => {
    describe('select-role prompt', () => {
      it('should return messages array', async () => {
        const result = await getPrompt('select-role', undefined);
        expect(result.messages).toBeDefined();
        expect(result.messages.length).toBeGreaterThan(0);
      });

      it('should have user role message', async () => {
        const result = await getPrompt('select-role', undefined);
        expect(result.messages[0].role).toBe('user');
      });

      it('should have text content', async () => {
        const result = await getPrompt('select-role', undefined);
        expect(result.messages[0].content.type).toBe('text');
        expect(typeof result.messages[0].content.text).toBe('string');
      });

      it('should mention roles_use tool', async () => {
        const result = await getPrompt('select-role', undefined);
        expect(result.messages[0].content.text).toContain('roles_use');
      });
    });

    describe('transform-preview prompt', () => {
      it('should ask for content when not provided', async () => {
        const result = await getPrompt('transform-preview', {});
        expect(result.messages[0].content.text).toContain('provide');
      });

      it('should transform provided content', async () => {
        const testContent = 'You are a helpful assistant.';
        const result = await getPrompt('transform-preview', { content: testContent });
        expect(result.messages[0].content.text).toContain('Transformation Preview');
      });

      it('should show parser used', async () => {
        const testContent = 'Act as a Python expert. Help users write clean code.';
        const result = await getPrompt('transform-preview', { content: testContent });
        expect(result.messages[0].content.text).toContain('Parser Used');
      });
    });

    describe('analyze-prompt prompt', () => {
      it('should ask for content when not provided', async () => {
        const result = await getPrompt('analyze-prompt', {});
        expect(result.messages[0].content.text).toContain('provide');
      });

      it('should analyze provided content', async () => {
        const testContent = 'You are a senior developer. Review code for bugs and security issues.';
        const result = await getPrompt('analyze-prompt', { content: testContent });
        expect(result.messages[0].content.text).toContain('Prompt Analysis Report');
      });

      it('should include structure detection', async () => {
        const testContent = 'You are an expert. Follow these rules: 1. Be helpful. 2. Be concise.';
        const result = await getPrompt('analyze-prompt', { content: testContent });
        expect(result.messages[0].content.text).toContain('Structure Detection');
      });

      it('should show role detection status', async () => {
        const testContent = 'You are a helpful assistant.';
        const result = await getPrompt('analyze-prompt', { content: testContent });
        expect(result.messages[0].content.text).toContain('Role Definition');
      });

      it('should list available parsers', async () => {
        const testContent = 'You are a test role.';
        const result = await getPrompt('analyze-prompt', { content: testContent });
        expect(result.messages[0].content.text).toContain('Available Parsers');
      });
    });

    describe('unknown prompt', () => {
      it('should throw error for unknown prompt', async () => {
        await expect(getPrompt('unknown-prompt', undefined)).rejects.toThrow('Unknown prompt');
      });
    });
  });
});
