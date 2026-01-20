import { describe, it, expect } from 'bun:test';
import {
  CURRENT_INDEX_VERSION,
  IndexedRoleSchema,
  SourceIndexSchema,
  IndexFileSchema,
  DEFAULT_INDEX,
  validateIndex,
  safeValidateIndex,
  validateSourceIndex,
  validateIndexedRole,
  isIndexExpired,
  getIndexAgeDays,
  type IndexedRole,
  type SourceIndex,
  type IndexFile,
} from './source-index.js';

describe('Source Index Schema', () => {
  describe('CURRENT_INDEX_VERSION', () => {
    it('should be defined as 1.0', () => {
      expect(CURRENT_INDEX_VERSION).toBe('1.0');
    });
  });

  describe('IndexedRoleSchema', () => {
    it('should validate a minimal indexed role', () => {
      const role = {
        file_name: 'code-reviewer.md',
        url: 'https://github.com/user/repo/blob/main/code-reviewer.md',
      };
      const result = IndexedRoleSchema.safeParse(role);
      expect(result.success).toBe(true);
    });

    it('should validate a complete indexed role', () => {
      const role: IndexedRole = {
        file_name: 'code-reviewer.md',
        name: 'Code Reviewer',
        description: 'An expert code reviewer',
        tags: ['development', 'code-review'],
        category: 'Development',
        url: 'https://github.com/user/repo/blob/main/code-reviewer.md',
      };
      const result = IndexedRoleSchema.safeParse(role);
      expect(result.success).toBe(true);
    });

    it('should reject empty file_name', () => {
      const role = {
        file_name: '',
        url: 'https://example.com/file.md',
      };
      const result = IndexedRoleSchema.safeParse(role);
      expect(result.success).toBe(false);
    });

    it('should reject invalid url', () => {
      const role = {
        file_name: 'test.md',
        url: 'not-a-url',
      };
      const result = IndexedRoleSchema.safeParse(role);
      expect(result.success).toBe(false);
    });

    it('should default tags to empty array', () => {
      const role = {
        file_name: 'test.md',
        url: 'https://example.com/test.md',
      };
      const result = IndexedRoleSchema.parse(role);
      expect(result.tags).toEqual([]);
    });
  });

  describe('SourceIndexSchema', () => {
    it('should validate a minimal source index', () => {
      const index: SourceIndex = {
        source_id: 'awesome-prompts',
        source_name: 'Awesome Prompts',
        source_url: 'https://github.com/user/awesome-prompts',
        indexed_at: '2025-01-18T10:00:00Z',
        total_count: 0,
        roles: [],
      };
      const result = SourceIndexSchema.safeParse(index);
      expect(result.success).toBe(true);
    });

    it('should validate a source index with roles', () => {
      const index: SourceIndex = {
        source_id: 'awesome-prompts',
        source_name: 'Awesome Prompts',
        source_url: 'https://github.com/user/awesome-prompts',
        indexed_at: '2025-01-18T10:00:00Z',
        total_count: 2,
        roles: [
          {
            file_name: 'role1.md',
            name: 'Role 1',
            url: 'https://github.com/user/repo/blob/main/role1.md',
            tags: [],
          },
          {
            file_name: 'role2.md',
            name: 'Role 2',
            url: 'https://github.com/user/repo/blob/main/role2.md',
            tags: [],
          },
        ],
      };
      const result = SourceIndexSchema.safeParse(index);
      expect(result.success).toBe(true);
    });

    it('should reject invalid datetime', () => {
      const index = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: 'not-a-date',
        total_count: 0,
        roles: [],
      };
      const result = SourceIndexSchema.safeParse(index);
      expect(result.success).toBe(false);
    });

    it('should reject negative total_count', () => {
      const index = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: '2025-01-18T10:00:00Z',
        total_count: -1,
        roles: [],
      };
      const result = SourceIndexSchema.safeParse(index);
      expect(result.success).toBe(false);
    });
  });

  describe('IndexFileSchema', () => {
    it('should provide defaults for empty object', () => {
      const result = IndexFileSchema.parse({});
      expect(result.schema_version).toBe(CURRENT_INDEX_VERSION);
      expect(result.sources).toEqual({});
    });

    it('should validate a complete index file', () => {
      const indexFile: IndexFile = {
        schema_version: '1.0',
        sources: {
          'awesome-prompts': {
            source_id: 'awesome-prompts',
            source_name: 'Awesome Prompts',
            source_url: 'https://github.com/user/awesome-prompts',
            indexed_at: '2025-01-18T10:00:00Z',
            total_count: 1,
            roles: [
              {
                file_name: 'test.md',
                url: 'https://example.com/test.md',
                tags: [],
              },
            ],
          },
        },
      };
      const result = IndexFileSchema.safeParse(indexFile);
      expect(result.success).toBe(true);
    });
  });

  describe('DEFAULT_INDEX', () => {
    it('should be a valid index file', () => {
      const result = IndexFileSchema.safeParse(DEFAULT_INDEX);
      expect(result.success).toBe(true);
    });

    it('should have expected default values', () => {
      expect(DEFAULT_INDEX.schema_version).toBe('1.0');
      expect(DEFAULT_INDEX.sources).toEqual({});
    });
  });

  describe('validateIndex', () => {
    it('should return parsed index for valid input', () => {
      const result = validateIndex({ sources: {} });
      expect(result.schema_version).toBe(CURRENT_INDEX_VERSION);
    });

    it('should throw error for invalid input', () => {
      expect(() => validateIndex({ sources: 'invalid' })).toThrow();
    });
  });

  describe('safeValidateIndex', () => {
    it('should return success result for valid input', () => {
      const result = safeValidateIndex({ sources: {} });
      expect(result.success).toBe(true);
    });

    it('should return error result for invalid input', () => {
      const result = safeValidateIndex({ sources: 'invalid' });
      expect(result.success).toBe(false);
    });
  });

  describe('validateSourceIndex', () => {
    it('should return parsed source index for valid input', () => {
      const input = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: '2025-01-18T10:00:00Z',
        total_count: 0,
        roles: [],
      };
      const result = validateSourceIndex(input);
      expect(result.source_id).toBe('test');
    });
  });

  describe('validateIndexedRole', () => {
    it('should return parsed indexed role for valid input', () => {
      const input = {
        file_name: 'test.md',
        url: 'https://example.com/test.md',
      };
      const result = validateIndexedRole(input);
      expect(result.file_name).toBe('test.md');
    });
  });

  describe('isIndexExpired', () => {
    it('should return true if index is older than maxAgeDays', () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 31);
      
      const sourceIndex: SourceIndex = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: oldDate.toISOString(),
        total_count: 0,
        roles: [],
      };
      
      expect(isIndexExpired(sourceIndex, 30)).toBe(true);
    });

    it('should return false if index is newer than maxAgeDays', () => {
      const recentDate = new Date();
      recentDate.setDate(recentDate.getDate() - 10);
      
      const sourceIndex: SourceIndex = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: recentDate.toISOString(),
        total_count: 0,
        roles: [],
      };
      
      expect(isIndexExpired(sourceIndex, 30)).toBe(false);
    });

    it('should return false for freshly indexed source', () => {
      const sourceIndex: SourceIndex = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      };
      
      expect(isIndexExpired(sourceIndex, 30)).toBe(false);
    });
  });

  describe('getIndexAgeDays', () => {
    it('should return 0 for freshly indexed source', () => {
      const sourceIndex: SourceIndex = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      };
      
      expect(getIndexAgeDays(sourceIndex)).toBe(0);
    });

    it('should return correct number of days', () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 15);
      
      const sourceIndex: SourceIndex = {
        source_id: 'test',
        source_name: 'Test',
        source_url: 'https://example.com',
        indexed_at: oldDate.toISOString(),
        total_count: 0,
        roles: [],
      };
      
      expect(getIndexAgeDays(sourceIndex)).toBe(15);
    });
  });
});
