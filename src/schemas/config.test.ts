import { describe, it, expect } from 'vitest';
import {
  ConfigSchema,
  SyncConfigSchema,
  DisplayConfigSchema,
  PathsConfigSchema,
  validateConfig,
  safeValidateConfig,
  DEFAULT_CONFIG,
  CURRENT_CONFIG_VERSION,
  type Config,
} from './config.js';

describe('Config Schema', () => {
  describe('CURRENT_CONFIG_VERSION', () => {
    it('should be defined as 1.0', () => {
      expect(CURRENT_CONFIG_VERSION).toBe('1.0');
    });
  });

  describe('SyncConfigSchema', () => {
    it('should provide defaults for empty object', () => {
      const result = SyncConfigSchema.parse({});
      expect(result.mode).toBe('manual');
      expect(result.check_interval).toBe('24h');
    });

    it('should accept valid sync mode', () => {
      const config = { mode: 'auto', check_interval: '12h' };
      const result = SyncConfigSchema.safeParse(config);
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.mode).toBe('auto');
      }
    });

    it('should reject invalid sync mode', () => {
      const config = { mode: 'invalid' };
      const result = SyncConfigSchema.safeParse(config);
      expect(result.success).toBe(false);
    });
  });

  describe('DisplayConfigSchema', () => {
    it('should provide defaults for empty object', () => {
      const result = DisplayConfigSchema.parse({});
      expect(result.default_limit).toBe(20);
      expect(result.show_source).toBe(true);
    });

    it('should accept custom values', () => {
      const config = { default_limit: 50, show_source: false };
      const result = DisplayConfigSchema.parse(config);
      expect(result.default_limit).toBe(50);
      expect(result.show_source).toBe(false);
    });

    it('should reject non-positive limit', () => {
      const config = { default_limit: 0 };
      const result = DisplayConfigSchema.safeParse(config);
      expect(result.success).toBe(false);
    });

    it('should reject negative limit', () => {
      const config = { default_limit: -5 };
      const result = DisplayConfigSchema.safeParse(config);
      expect(result.success).toBe(false);
    });
  });

  describe('PathsConfigSchema', () => {
    it('should provide null defaults for empty object', () => {
      const result = PathsConfigSchema.parse({});
      expect(result.roles_dir).toBeNull();
      expect(result.sources_file).toBeNull();
    });

    it('should accept custom paths', () => {
      const config = {
        roles_dir: '/custom/roles',
        sources_file: '/custom/sources.yaml',
      };
      const result = PathsConfigSchema.parse(config);
      expect(result.roles_dir).toBe('/custom/roles');
      expect(result.sources_file).toBe('/custom/sources.yaml');
    });
  });

  describe('ConfigSchema (complete)', () => {
    it('should provide all defaults for empty object', () => {
      const result = ConfigSchema.parse({});
      expect(result.schema_version).toBe(CURRENT_CONFIG_VERSION);
      expect(result.sync.mode).toBe('manual');
      expect(result.display.default_limit).toBe(20);
      expect(result.paths.roles_dir).toBeNull();
    });

    it('should validate a complete config', () => {
      const config: Config = {
        schema_version: '1.0',
        sync: {
          mode: 'auto',
          check_interval: '12h',
        },
        display: {
          default_limit: 30,
          show_source: false,
        },
        paths: {
          roles_dir: '/home/user/roles',
          sources_file: null,
        },
      };
      const result = ConfigSchema.safeParse(config);
      expect(result.success).toBe(true);
    });

    it('should allow partial config and fill defaults', () => {
      const config = {
        sync: { mode: 'auto' as const },
      };
      const result = ConfigSchema.parse(config);
      expect(result.sync.mode).toBe('auto');
      expect(result.sync.check_interval).toBe('24h'); // default
      expect(result.display.default_limit).toBe(20); // default
    });
  });

  describe('DEFAULT_CONFIG', () => {
    it('should be a valid config', () => {
      const result = ConfigSchema.safeParse(DEFAULT_CONFIG);
      expect(result.success).toBe(true);
    });

    it('should have expected default values', () => {
      expect(DEFAULT_CONFIG.schema_version).toBe('1.0');
      expect(DEFAULT_CONFIG.sync.mode).toBe('manual');
      expect(DEFAULT_CONFIG.sync.check_interval).toBe('24h');
      expect(DEFAULT_CONFIG.display.default_limit).toBe(20);
      expect(DEFAULT_CONFIG.display.show_source).toBe(true);
      expect(DEFAULT_CONFIG.paths.roles_dir).toBeNull();
      expect(DEFAULT_CONFIG.paths.sources_file).toBeNull();
    });
  });

  describe('validateConfig', () => {
    it('should return parsed config for valid input', () => {
      const config = { sync: { mode: 'manual' as const } };
      const result = validateConfig(config);
      expect(result.sync.mode).toBe('manual');
      expect(result.schema_version).toBe(CURRENT_CONFIG_VERSION);
    });

    it('should throw error for invalid input', () => {
      const invalidConfig = { sync: { mode: 'invalid-mode' } };
      expect(() => validateConfig(invalidConfig)).toThrow();
    });
  });

  describe('safeValidateConfig', () => {
    it('should return success result for valid input', () => {
      const config = {};
      const result = safeValidateConfig(config);
      expect(result.success).toBe(true);
    });

    it('should return error result for invalid input without throwing', () => {
      const invalidConfig = { display: { default_limit: -1 } };
      const result = safeValidateConfig(invalidConfig);
      expect(result.success).toBe(false);
    });
  });
});
