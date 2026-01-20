import { describe, it, expect } from 'vitest';
import {
  toKebabCase,
  generateRoleId,
  generateShortId,
  generateUniqueId,
  isValidId,
  calculateHash,
  calculateHashWithPrefix,
} from './id.js';

describe('ID Utility', () => {
  describe('toKebabCase', () => {
    it('should convert simple string to kebab-case', () => {
      expect(toKebabCase('Hello World')).toBe('hello-world');
    });

    it('should convert camelCase to kebab-case', () => {
      expect(toKebabCase('codeReviewer')).toBe('codereviewer');
    });

    it('should convert PascalCase to kebab-case', () => {
      expect(toKebabCase('CodeReviewer')).toBe('codereviewer');
    });

    it('should handle multiple spaces', () => {
      expect(toKebabCase('Hello   World')).toBe('hello-world');
    });

    it('should handle special characters', () => {
      expect(toKebabCase('Hello, World!')).toBe('hello-world');
    });

    it('should handle leading/trailing spaces', () => {
      expect(toKebabCase('  Hello World  ')).toBe('hello-world');
    });

    it('should handle numbers', () => {
      expect(toKebabCase('Python 3 Expert')).toBe('python-3-expert');
    });

    it('should handle Chinese characters (remove them)', () => {
      expect(toKebabCase('資深 Code Reviewer')).toBe('code-reviewer');
    });

    it('should handle empty string', () => {
      expect(toKebabCase('')).toBe('');
    });

    it('should handle only special characters', () => {
      expect(toKebabCase('!!!')).toBe('');
    });
  });

  describe('generateRoleId', () => {
    it('should generate ID from name', () => {
      expect(generateRoleId('Senior Code Reviewer')).toBe('senior-code-reviewer');
    });

    it('should generate random ID for empty result', () => {
      const id = generateRoleId('!!!');
      expect(id).toMatch(/^role-[a-f0-9]{8}$/);
    });

    it('should handle Chinese-only names', () => {
      const id = generateRoleId('資深程式審查員');
      expect(id).toMatch(/^role-[a-f0-9]{8}$/);
    });
  });

  describe('generateShortId', () => {
    it('should generate 8 character hex string', () => {
      const id = generateShortId();
      expect(id).toMatch(/^[a-f0-9]{8}$/);
    });

    it('should generate unique IDs', () => {
      const ids = new Set<string>();
      for (let i = 0; i < 100; i++) {
        ids.add(generateShortId());
      }
      expect(ids.size).toBe(100);
    });
  });

  describe('generateUniqueId', () => {
    it('should return base ID if not in existing list', () => {
      const result = generateUniqueId('code-reviewer', ['other-role']);
      expect(result).toBe('code-reviewer');
    });

    it('should append -1 if base ID exists', () => {
      const result = generateUniqueId('code-reviewer', ['code-reviewer']);
      expect(result).toBe('code-reviewer-1');
    });

    it('should increment suffix until unique', () => {
      const existing = ['code-reviewer', 'code-reviewer-1', 'code-reviewer-2'];
      const result = generateUniqueId('code-reviewer', existing);
      expect(result).toBe('code-reviewer-3');
    });

    it('should handle empty existing list', () => {
      const result = generateUniqueId('code-reviewer', []);
      expect(result).toBe('code-reviewer');
    });
  });

  describe('isValidId', () => {
    it('should return true for valid kebab-case ID', () => {
      expect(isValidId('code-reviewer')).toBe(true);
      expect(isValidId('senior-code-reviewer')).toBe(true);
      expect(isValidId('python3-expert')).toBe(true);
      expect(isValidId('a')).toBe(true);
      expect(isValidId('abc123')).toBe(true);
    });

    it('should return false for invalid IDs', () => {
      expect(isValidId('Code-Reviewer')).toBe(false); // uppercase
      expect(isValidId('code_reviewer')).toBe(false); // underscore
      expect(isValidId('-code-reviewer')).toBe(false); // leading hyphen
      expect(isValidId('code-reviewer-')).toBe(false); // trailing hyphen
      expect(isValidId('code--reviewer')).toBe(false); // double hyphen
      expect(isValidId('')).toBe(false); // empty
      expect(isValidId('123')).toBe(true); // numbers only is valid
    });
  });

  describe('calculateHash', () => {
    it('should calculate SHA256 hash', () => {
      const hash = calculateHash('hello world');
      expect(hash).toBe('b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9');
    });

    it('should return different hashes for different content', () => {
      const hash1 = calculateHash('content 1');
      const hash2 = calculateHash('content 2');
      expect(hash1).not.toBe(hash2);
    });

    it('should return same hash for same content', () => {
      const hash1 = calculateHash('same content');
      const hash2 = calculateHash('same content');
      expect(hash1).toBe(hash2);
    });
  });

  describe('calculateHashWithPrefix', () => {
    it('should return hash with sha256 prefix', () => {
      const hash = calculateHashWithPrefix('hello world');
      expect(hash).toMatch(/^sha256:[a-f0-9]{64}$/);
      expect(hash).toBe('sha256:b94d27b9934d3e08a52e52d7da7dabfac484efe37a5380ee9088f7ace2efcde9');
    });
  });
});
