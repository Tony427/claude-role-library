import { describe, it, expect } from 'vitest';
import {
  FavoritesSchema,
  validateFavorites,
  safeValidateFavorites,
  DEFAULT_FAVORITES,
  CURRENT_FAVORITES_VERSION,
  type Favorites,
} from './favorites.js';

describe('Favorites Schema', () => {
  describe('CURRENT_FAVORITES_VERSION', () => {
    it('should be defined as 1.0', () => {
      expect(CURRENT_FAVORITES_VERSION).toBe('1.0');
    });
  });

  describe('FavoritesSchema', () => {
    it('should provide defaults for empty object', () => {
      const result = FavoritesSchema.parse({});
      expect(result.schema_version).toBe(CURRENT_FAVORITES_VERSION);
      expect(result.roles).toEqual([]);
      expect(result.last_used).toBeNull();
    });

    it('should validate favorites with roles', () => {
      const favorites: Favorites = {
        schema_version: '1.0',
        roles: ['code-reviewer', 'seo-expert', 'technical-writer'],
        last_used: 'code-reviewer',
      };
      const result = FavoritesSchema.safeParse(favorites);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.roles).toHaveLength(3);
        expect(result.data.last_used).toBe('code-reviewer');
      }
    });

    it('should accept null for last_used', () => {
      const favorites = {
        roles: ['test-role'],
        last_used: null,
      };
      const result = FavoritesSchema.safeParse(favorites);
      expect(result.success).toBe(true);
    });

    it('should preserve role order', () => {
      const favorites = {
        roles: ['first', 'second', 'third'],
      };
      const result = FavoritesSchema.parse(favorites);
      expect(result.roles[0]).toBe('first');
      expect(result.roles[1]).toBe('second');
      expect(result.roles[2]).toBe('third');
    });
  });

  describe('DEFAULT_FAVORITES', () => {
    it('should be a valid favorites object', () => {
      const result = FavoritesSchema.safeParse(DEFAULT_FAVORITES);
      expect(result.success).toBe(true);
    });

    it('should have expected default values', () => {
      expect(DEFAULT_FAVORITES.schema_version).toBe('1.0');
      expect(DEFAULT_FAVORITES.roles).toEqual([]);
      expect(DEFAULT_FAVORITES.last_used).toBeNull();
    });
  });

  describe('validateFavorites', () => {
    it('should return parsed favorites for valid input', () => {
      const favorites = { roles: ['test-role'] };
      const result = validateFavorites(favorites);
      expect(result.roles).toContain('test-role');
      expect(result.schema_version).toBe(CURRENT_FAVORITES_VERSION);
    });

    it('should throw error for invalid input', () => {
      const invalidFavorites = { roles: 'not-an-array' };
      expect(() => validateFavorites(invalidFavorites)).toThrow();
    });
  });

  describe('safeValidateFavorites', () => {
    it('should return success result for valid input', () => {
      const favorites = {};
      const result = safeValidateFavorites(favorites);
      expect(result.success).toBe(true);
    });

    it('should return error result for invalid input without throwing', () => {
      const invalidFavorites = { roles: [123, 456] }; // should be strings
      const result = safeValidateFavorites(invalidFavorites);
      expect(result.success).toBe(false);
    });
  });
});
