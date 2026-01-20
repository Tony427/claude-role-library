import { describe, it, expect } from 'vitest';
import {
  SourcesSchema,
  SourceEntrySchema,
  SourceOptionsSchema,
  validateSources,
  safeValidateSources,
  validateSourceEntry,
  DEFAULT_SOURCES,
  CURRENT_SOURCES_VERSION,
  type Sources,
  type SourceEntry,
} from './sources.js';

describe('Sources Schema', () => {
  describe('CURRENT_SOURCES_VERSION', () => {
    it('should be defined as 1.0', () => {
      expect(CURRENT_SOURCES_VERSION).toBe('1.0');
    });
  });

  describe('SourceOptionsSchema', () => {
    it('should accept github-specific options', () => {
      const options = {
        branch: 'main',
        path: 'prompts/',
      };
      const result = SourceOptionsSchema.safeParse(options);
      expect(result.success).toBe(true);
    });

    it('should accept empty object', () => {
      const result = SourceOptionsSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should allow additional options (passthrough)', () => {
      const options = {
        branch: 'main',
        customOption: 'value',
      };
      const result = SourceOptionsSchema.parse(options);
      expect(result.customOption).toBe('value');
    });
  });

  describe('SourceEntrySchema', () => {
    it('should validate a minimal source entry', () => {
      const entry: SourceEntry = {
        id: 'awesome-prompts',
        name: 'Awesome Prompts',
        type: 'github',
        url: 'https://github.com/user/repo',
        enabled: true,
      };
      const result = SourceEntrySchema.safeParse(entry);
      expect(result.success).toBe(true);
    });

    it('should validate a complete source entry', () => {
      const entry: SourceEntry = {
        id: 'awesome-claude-prompts',
        name: 'Awesome Claude Prompts',
        type: 'github',
        url: 'https://github.com/langgptai/awesome-claude-prompts',
        enabled: true,
        added_at: '2025-01-15T10:30:00Z',
        options: {
          branch: 'main',
          path: 'prompts/',
        },
      };
      const result = SourceEntrySchema.safeParse(entry);
      expect(result.success).toBe(true);
    });

    it('should reject invalid id format', () => {
      const entry = {
        id: 'Invalid_ID',
        name: 'Test',
        type: 'github',
        url: 'https://github.com/user/repo',
      };
      const result = SourceEntrySchema.safeParse(entry);
      expect(result.success).toBe(false);
    });

    it('should reject empty name', () => {
      const entry = {
        id: 'test-source',
        name: '',
        type: 'github',
        url: 'https://github.com/user/repo',
      };
      const result = SourceEntrySchema.safeParse(entry);
      expect(result.success).toBe(false);
    });

    it('should reject invalid URL', () => {
      const entry = {
        id: 'test-source',
        name: 'Test Source',
        type: 'github',
        url: 'not-a-valid-url',
      };
      const result = SourceEntrySchema.safeParse(entry);
      expect(result.success).toBe(false);
    });

    it('should default enabled to true', () => {
      const entry = {
        id: 'test-source',
        name: 'Test Source',
        type: 'github',
        url: 'https://github.com/user/repo',
      };
      const result = SourceEntrySchema.parse(entry);
      expect(result.enabled).toBe(true);
    });
  });

  describe('SourcesSchema', () => {
    it('should provide defaults for empty object', () => {
      const result = SourcesSchema.parse({});
      expect(result.schema_version).toBe(CURRENT_SOURCES_VERSION);
      expect(result.sources).toEqual([]);
    });

    it('should validate sources with multiple entries', () => {
      const sources: Sources = {
        schema_version: '1.0',
        sources: [
          {
            id: 'source-one',
            name: 'Source One',
            type: 'github',
            url: 'https://github.com/user/repo1',
            enabled: true,
          },
          {
            id: 'source-two',
            name: 'Source Two',
            type: 'url',
            url: 'https://example.com/prompts',
            enabled: false,
          },
        ],
      };
      const result = SourcesSchema.safeParse(sources);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.sources).toHaveLength(2);
      }
    });
  });

  describe('DEFAULT_SOURCES', () => {
    it('should be a valid sources object', () => {
      const result = SourcesSchema.safeParse(DEFAULT_SOURCES);
      expect(result.success).toBe(true);
    });

    it('should have expected default values', () => {
      expect(DEFAULT_SOURCES.schema_version).toBe('1.0');
      expect(DEFAULT_SOURCES.sources).toEqual([]);
    });
  });

  describe('validateSources', () => {
    it('should return parsed sources for valid input', () => {
      const sources = { sources: [] };
      const result = validateSources(sources);
      expect(result.sources).toEqual([]);
      expect(result.schema_version).toBe(CURRENT_SOURCES_VERSION);
    });

    it('should throw error for invalid input', () => {
      const invalidSources = {
        sources: [{ id: 'Invalid_ID', name: 'Test', type: 'github', url: 'invalid' }],
      };
      expect(() => validateSources(invalidSources)).toThrow();
    });
  });

  describe('safeValidateSources', () => {
    it('should return success result for valid input', () => {
      const sources = {};
      const result = safeValidateSources(sources);
      expect(result.success).toBe(true);
    });

    it('should return error result for invalid input without throwing', () => {
      const invalidSources = { sources: 'not-an-array' };
      const result = safeValidateSources(invalidSources);
      expect(result.success).toBe(false);
    });
  });

  describe('validateSourceEntry', () => {
    it('should return parsed entry for valid input', () => {
      const entry = {
        id: 'test-source',
        name: 'Test Source',
        type: 'github',
        url: 'https://github.com/user/repo',
      };
      const result = validateSourceEntry(entry);
      expect(result.id).toBe('test-source');
      expect(result.enabled).toBe(true);
    });

    it('should throw error for invalid input', () => {
      const invalidEntry = { id: 'test' }; // missing required fields
      expect(() => validateSourceEntry(invalidEntry)).toThrow();
    });
  });
});
