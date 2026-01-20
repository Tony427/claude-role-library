import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import {
  readYaml,
  readYamlAsync,
  writeYaml,
  writeYamlAsync,
  parseYaml,
  stringifyYaml,
  isValidYamlFile,
  isValidYamlFileAsync,
  readYamlOrDefault,
  readYamlOrDefaultAsync,
} from './yaml.js';

describe('YAML Utility', () => {
  const testDir = path.join(os.tmpdir(), 'claude-role-library-yaml-test-' + Date.now());
  const testFile = path.join(testDir, 'test.yaml');

  beforeEach(() => {
    fs.mkdirSync(testDir, { recursive: true });
  });

  afterEach(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true });
    }
  });

  describe('parseYaml', () => {
    it('should parse simple YAML string', () => {
      const yaml = 'name: test\nvalue: 123';
      const result = parseYaml<{ name: string; value: number }>(yaml);
      expect(result.name).toBe('test');
      expect(result.value).toBe(123);
    });

    it('should parse YAML with nested objects', () => {
      const yaml = `
metadata:
  id: test-role
  name: Test Role
prompt:
  role: You are a test assistant
`;
      const result = parseYaml<{ metadata: { id: string; name: string }; prompt: { role: string } }>(yaml);
      expect(result.metadata.id).toBe('test-role');
      expect(result.prompt.role).toBe('You are a test assistant');
    });

    it('should parse YAML with arrays', () => {
      const yaml = `
tags:
  - one
  - two
  - three
`;
      const result = parseYaml<{ tags: string[] }>(yaml);
      expect(result.tags).toEqual(['one', 'two', 'three']);
    });

    it('should handle empty YAML', () => {
      const yaml = '';
      const result = parseYaml(yaml);
      expect(result).toBeNull();
    });
  });

  describe('stringifyYaml', () => {
    it('should stringify simple object', () => {
      const data = { name: 'test', value: 123 };
      const result = stringifyYaml(data);
      expect(result).toContain('name: test');
      expect(result).toContain('value: 123');
    });

    it('should stringify nested object', () => {
      const data = {
        metadata: { id: 'test' },
        prompt: { role: 'test role' },
      };
      const result = stringifyYaml(data);
      expect(result).toContain('metadata:');
      expect(result).toContain('id: test');
    });

    it('should preserve multi-line strings', () => {
      const data = {
        prompt: {
          role: 'Line 1\nLine 2\nLine 3',
        },
      };
      const result = stringifyYaml(data);
      const parsed = parseYaml<typeof data>(result);
      expect(parsed.prompt.role).toBe('Line 1\nLine 2\nLine 3');
    });
  });

  describe('writeYaml and readYaml', () => {
    it('should write and read YAML file', () => {
      const data = { name: 'test', value: 123 };
      writeYaml(testFile, data);
      
      expect(fs.existsSync(testFile)).toBe(true);
      
      const result = readYaml<typeof data>(testFile);
      expect(result.name).toBe('test');
      expect(result.value).toBe(123);
    });

    it('should throw error when reading non-existent file', () => {
      expect(() => readYaml('/non/existent/file.yaml')).toThrow();
    });

    it('should handle complex nested data', () => {
      const data = {
        schema_version: '1.0',
        metadata: {
          id: 'test-role',
          name: 'Test Role',
          tags: ['dev', 'test'],
        },
        prompt: {
          role: 'You are a test assistant.',
          constraints: ['Be helpful', 'Be concise'],
        },
      };
      
      writeYaml(testFile, data);
      const result = readYaml<typeof data>(testFile);
      
      expect(result.schema_version).toBe('1.0');
      expect(result.metadata.tags).toEqual(['dev', 'test']);
      expect(result.prompt.constraints).toHaveLength(2);
    });
  });

  describe('writeYamlAsync and readYamlAsync', () => {
    it('should write and read YAML file asynchronously', async () => {
      const data = { name: 'async-test', value: 456 };
      await writeYamlAsync(testFile, data);
      
      expect(fs.existsSync(testFile)).toBe(true);
      
      const result = await readYamlAsync<typeof data>(testFile);
      expect(result.name).toBe('async-test');
      expect(result.value).toBe(456);
    });

    it('should reject when reading non-existent file', async () => {
      await expect(readYamlAsync('/non/existent/file.yaml')).rejects.toThrow();
    });
  });

  describe('isValidYamlFile', () => {
    it('should return true for valid YAML file', () => {
      writeYaml(testFile, { test: true });
      expect(isValidYamlFile(testFile)).toBe(true);
    });

    it('should return false for non-existent file', () => {
      expect(isValidYamlFile('/non/existent/file.yaml')).toBe(false);
    });

    it('should return false for invalid YAML content', () => {
      // Write invalid YAML
      fs.writeFileSync(testFile, '{ invalid yaml: [', 'utf-8');
      expect(isValidYamlFile(testFile)).toBe(false);
    });
  });

  describe('isValidYamlFileAsync', () => {
    it('should return true for valid YAML file', async () => {
      await writeYamlAsync(testFile, { test: true });
      expect(await isValidYamlFileAsync(testFile)).toBe(true);
    });

    it('should return false for non-existent file', async () => {
      expect(await isValidYamlFileAsync('/non/existent/file.yaml')).toBe(false);
    });
  });

  describe('readYamlOrDefault', () => {
    it('should return file content when file exists', () => {
      const data = { name: 'exists' };
      writeYaml(testFile, data);
      
      const result = readYamlOrDefault(testFile, { name: 'default' });
      expect(result.name).toBe('exists');
    });

    it('should return default when file does not exist', () => {
      const defaultValue = { name: 'default', value: 0 };
      const result = readYamlOrDefault('/non/existent/file.yaml', defaultValue);
      expect(result).toEqual(defaultValue);
    });
  });

  describe('readYamlOrDefaultAsync', () => {
    it('should return file content when file exists', async () => {
      const data = { name: 'exists-async' };
      await writeYamlAsync(testFile, data);
      
      const result = await readYamlOrDefaultAsync(testFile, { name: 'default' });
      expect(result.name).toBe('exists-async');
    });

    it('should return default when file does not exist', async () => {
      const defaultValue = { name: 'default', value: 0 };
      const result = await readYamlOrDefaultAsync('/non/existent/file.yaml', defaultValue);
      expect(result).toEqual(defaultValue);
    });
  });
});
