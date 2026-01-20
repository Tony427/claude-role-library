import { describe, it, expect } from 'bun:test';
import {
  buildTransformPrompt,
  buildSyncConfirmPrompt,
  compareRolePrompts,
  parseYamlFromResponse,
} from './transform.js';

describe('Transform Utilities', () => {
  describe('buildTransformPrompt', () => {
    it('should build a prompt with source info and content', () => {
      const prompt = buildTransformPrompt(
        'You are a helpful assistant.',
        'https://github.com/user/repo/blob/main/prompt.md',
        'github'
      );

      expect(prompt).toContain('https://github.com/user/repo/blob/main/prompt.md');
      expect(prompt).toContain('github');
      expect(prompt).toContain('You are a helpful assistant.');
      expect(prompt).toContain('Target Format');
      expect(prompt).toContain('name:');
      expect(prompt).toContain('role:');
    });

    it('should include all required fields in the template', () => {
      const prompt = buildTransformPrompt('content', 'url', 'type');

      expect(prompt).toContain('name');
      expect(prompt).toContain('description');
      expect(prompt).toContain('tags');
      expect(prompt).toContain('category');
      expect(prompt).toContain('role');
      expect(prompt).toContain('context');
      expect(prompt).toContain('constraints');
      expect(prompt).toContain('output_format');
    });
  });

  describe('buildSyncConfirmPrompt', () => {
    it('should build a confirmation prompt with changes', () => {
      const prompt = buildSyncConfirmPrompt(
        'test-role',
        'Test Role',
        [
          { field: 'Name', oldValue: 'Old Name', newValue: 'New Name' },
          { field: 'Description', oldValue: 'Old desc', newValue: 'New desc' },
        ]
      );

      expect(prompt).toContain('Test Role');
      expect(prompt).toContain('test-role');
      expect(prompt).toContain('Old Name');
      expect(prompt).toContain('New Name');
      expect(prompt).toContain('Accept');
      expect(prompt).toContain('Skip');
    });

    it('should truncate long values', () => {
      const longValue = 'a'.repeat(300);
      const prompt = buildSyncConfirmPrompt(
        'test-role',
        'Test Role',
        [{ field: 'Content', oldValue: longValue }]
      );

      expect(prompt).toContain('...');
      expect(prompt.length).toBeLessThan(longValue.length + 500);
    });
  });

  describe('compareRolePrompts', () => {
    it('should detect name changes', () => {
      const changes = compareRolePrompts(
        { role: 'test', name: 'Old Name' },
        { role: 'test', name: 'New Name' }
      );

      expect(changes).toHaveLength(1);
      expect(changes[0].field).toBe('Name');
      expect(changes[0].oldValue).toBe('Old Name');
      expect(changes[0].newValue).toBe('New Name');
    });

    it('should detect multiple changes', () => {
      const changes = compareRolePrompts(
        { role: 'old role', name: 'Name', description: 'old desc' },
        { role: 'new role', name: 'Name', description: 'new desc' }
      );

      expect(changes).toHaveLength(2);
      expect(changes.map(c => c.field)).toContain('Role Prompt');
      expect(changes.map(c => c.field)).toContain('Description');
    });

    it('should detect constraint changes', () => {
      const changes = compareRolePrompts(
        { role: 'test', constraints: ['rule 1', 'rule 2'] },
        { role: 'test', constraints: ['rule 1', 'rule 3'] }
      );

      expect(changes).toHaveLength(1);
      expect(changes[0].field).toBe('Constraints');
    });

    it('should return empty array for identical prompts', () => {
      const prompt = { role: 'test', name: 'Name', description: 'desc' };
      const changes = compareRolePrompts(prompt, prompt);

      expect(changes).toHaveLength(0);
    });
  });

  describe('parseYamlFromResponse', () => {
    it('should extract YAML from code fence', () => {
      const response = `Here's the transformation:

\`\`\`yaml
name: "Test Role"
description: "A test"
role: |
  You are a test assistant.
\`\`\`

Let me know if this looks good!`;

      const yaml = parseYamlFromResponse(response);
      expect(yaml).toContain('name: "Test Role"');
      expect(yaml).toContain('description: "A test"');
    });

    it('should handle yml code fence', () => {
      const response = `\`\`\`yml
name: Test
role: You are helpful.
\`\`\``;

      const yaml = parseYamlFromResponse(response);
      expect(yaml).toContain('name: Test');
    });

    it('should extract YAML without code fence', () => {
      const response = `Here's the content:

name: "Direct YAML"
description: "Without fence"
role: |
  You are a test.

That's all!`;

      const yaml = parseYamlFromResponse(response);
      expect(yaml).toContain('name: "Direct YAML"');
    });

    it('should return null for no YAML content', () => {
      const response = 'This is just plain text with no YAML.';
      const yaml = parseYamlFromResponse(response);
      expect(yaml).toBeNull();
    });
  });
});
