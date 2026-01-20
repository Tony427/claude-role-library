import { describe, it, expect } from 'vitest';
import {
  RoleSchema,
  RoleMetadataSchema,
  RolePromptSchema,
  RoleSourceSchema,
  validateRole,
  safeValidateRole,
  CURRENT_SCHEMA_VERSION,
  type Role,
  type CreateRoleInput,
} from './role.js';

describe('Role Schema', () => {
  describe('CURRENT_SCHEMA_VERSION', () => {
    it('should be defined as 1.0', () => {
      expect(CURRENT_SCHEMA_VERSION).toBe('1.0');
    });
  });

  describe('RoleMetadataSchema', () => {
    it('should validate valid metadata', () => {
      const validMetadata = {
        id: 'senior-code-reviewer',
        name: 'Senior Code Reviewer',
      };
      const result = RoleMetadataSchema.safeParse(validMetadata);
      expect(result.success).toBe(true);
    });

    it('should reject invalid id format (not kebab-case)', () => {
      const invalidMetadata = {
        id: 'Senior_Code_Reviewer', // Should be kebab-case
        name: 'Senior Code Reviewer',
      };
      const result = RoleMetadataSchema.safeParse(invalidMetadata);
      expect(result.success).toBe(false);
    });

    it('should reject empty name', () => {
      const invalidMetadata = {
        id: 'test-role',
        name: '',
      };
      const result = RoleMetadataSchema.safeParse(invalidMetadata);
      expect(result.success).toBe(false);
    });

    it('should provide default empty array for tags', () => {
      const metadata = {
        id: 'test-role',
        name: 'Test Role',
      };
      const result = RoleMetadataSchema.parse(metadata);
      expect(result.tags).toEqual([]);
    });

    it('should accept optional fields', () => {
      const fullMetadata = {
        id: 'test-role',
        name: 'Test Role',
        original_name: 'Original Name',
        description: 'A test role',
        tags: ['test', 'development'],
        category: 'Testing',
        created_at: '2025-01-15T10:30:00Z',
        updated_at: '2025-01-15T10:30:00Z',
      };
      const result = RoleMetadataSchema.safeParse(fullMetadata);
      expect(result.success).toBe(true);
    });
  });

  describe('RoleSourceSchema', () => {
    it('should validate manual source type', () => {
      const source = { type: 'manual' };
      const result = RoleSourceSchema.safeParse(source);
      expect(result.success).toBe(true);
    });

    it('should validate github source with URL', () => {
      const source = {
        type: 'github',
        url: 'https://github.com/user/repo',
        raw_url: 'https://raw.githubusercontent.com/user/repo/main/file.md',
        synced_at: '2025-01-15T10:30:00Z',
        source_hash: 'sha256:abc123',
      };
      const result = RoleSourceSchema.safeParse(source);
      expect(result.success).toBe(true);
    });

    it('should reject invalid source type', () => {
      const source = { type: 'invalid-type' };
      const result = RoleSourceSchema.safeParse(source);
      expect(result.success).toBe(false);
    });

    it('should reject invalid URL format', () => {
      const source = {
        type: 'github',
        url: 'not-a-valid-url',
      };
      const result = RoleSourceSchema.safeParse(source);
      expect(result.success).toBe(false);
    });
  });

  describe('RolePromptSchema', () => {
    it('should validate minimal prompt with only role', () => {
      const prompt = {
        role: 'You are a helpful assistant.',
      };
      const result = RolePromptSchema.safeParse(prompt);
      expect(result.success).toBe(true);
    });

    it('should reject empty role', () => {
      const prompt = {
        role: '',
      };
      const result = RolePromptSchema.safeParse(prompt);
      expect(result.success).toBe(false);
    });

    it('should validate full prompt structure', () => {
      const prompt = {
        role: 'You are a senior code reviewer.',
        context: 'Focus on Python best practices.',
        constraints: ['Be constructive', 'Explain reasoning'],
        output_format: '## Summary\n## Issues\n## Suggestions',
        examples: [
          {
            user: 'Review this code',
            assistant: '## Summary\nThe code looks good...',
          },
        ],
      };
      const result = RolePromptSchema.safeParse(prompt);
      expect(result.success).toBe(true);
    });
  });

  describe('RoleSchema (complete)', () => {
    it('should validate a minimal valid role', () => {
      const role = {
        metadata: {
          id: 'test-role',
          name: 'Test Role',
        },
        prompt: {
          role: 'You are a test assistant.',
        },
      };
      const result = RoleSchema.safeParse(role);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.schema_version).toBe(CURRENT_SCHEMA_VERSION);
      }
    });

    it('should validate a complete role with all fields', () => {
      const role: Role = {
        schema_version: '1.0',
        metadata: {
          id: 'senior-code-reviewer',
          name: '資深代碼審查員',
          original_name: 'Senior Python Code Reviewer',
          description: '專精於 Python 的資深代碼審查員',
          tags: ['development', 'python', 'code-review'],
          category: '開發',
          created_at: '2025-01-15T10:30:00Z',
          updated_at: '2025-01-15T10:30:00Z',
        },
        source: {
          type: 'github',
          url: 'https://github.com/user/repo/blob/main/prompts/code-reviewer.md',
          raw_url: 'https://raw.githubusercontent.com/user/repo/main/prompts/code-reviewer.md',
          synced_at: '2025-01-15T10:30:00Z',
          source_hash: 'sha256:abc123def456',
          source_version: 'commit:a1b2c3d',
        },
        prompt: {
          role: 'You are a senior Python code reviewer with 10+ years of experience.',
          context: 'Focus on code quality, security, and performance.',
          constraints: [
            'Always explain the reasoning behind suggestions',
            'Be constructive, not critical',
          ],
          output_format: '## Summary\n## Issues\n## Suggestions',
          examples: [
            {
              user: '請幫我 review 這段 code...',
              assistant: '## Summary\n這段程式碼實作了用戶認證功能...',
            },
          ],
        },
      };
      const result = RoleSchema.safeParse(role);
      expect(result.success).toBe(true);
    });

    it('should reject role without metadata', () => {
      const role = {
        prompt: {
          role: 'You are a test assistant.',
        },
      };
      const result = RoleSchema.safeParse(role);
      expect(result.success).toBe(false);
    });

    it('should reject role without prompt', () => {
      const role = {
        metadata: {
          id: 'test-role',
          name: 'Test Role',
        },
      };
      const result = RoleSchema.safeParse(role);
      expect(result.success).toBe(false);
    });
  });

  describe('validateRole', () => {
    it('should return parsed role for valid input', () => {
      const role = {
        metadata: {
          id: 'test-role',
          name: 'Test Role',
        },
        prompt: {
          role: 'You are a test assistant.',
        },
      };
      const result = validateRole(role);
      expect(result.metadata.id).toBe('test-role');
      expect(result.schema_version).toBe(CURRENT_SCHEMA_VERSION);
    });

    it('should throw error for invalid input', () => {
      const invalidRole = {
        metadata: {
          id: 'Invalid_ID',
          name: 'Test',
        },
        prompt: {
          role: 'Test',
        },
      };
      expect(() => validateRole(invalidRole)).toThrow();
    });
  });

  describe('safeValidateRole', () => {
    it('should return success result for valid input', () => {
      const role = {
        metadata: {
          id: 'test-role',
          name: 'Test Role',
        },
        prompt: {
          role: 'You are a test assistant.',
        },
      };
      const result = safeValidateRole(role);
      expect(result.success).toBe(true);
    });

    it('should return error result for invalid input without throwing', () => {
      const invalidRole = { invalid: 'data' };
      const result = safeValidateRole(invalidRole);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error).toBeDefined();
      }
    });
  });
});
