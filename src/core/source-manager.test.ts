import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { SourceManager } from './source-manager.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('SourceManager', () => {
  let manager: SourceManager;
  let testDir: string;
  let originalEnv: string | undefined;

  beforeEach(async () => {
    // Create a temp directory for testing
    testDir = path.join(os.tmpdir(), `claude-role-library-source-test-${Date.now()}`);
    await fs.mkdir(testDir, { recursive: true });

    // Set XDG_CONFIG_HOME to our test directory
    originalEnv = process.env.XDG_CONFIG_HOME;
    process.env.XDG_CONFIG_HOME = testDir;

    // Create a fresh manager instance
    manager = new SourceManager();
  });

  afterEach(async () => {
    // Restore environment
    if (originalEnv !== undefined) {
      process.env.XDG_CONFIG_HOME = originalEnv;
    } else {
      delete process.env.XDG_CONFIG_HOME;
    }

    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('init', () => {
    it('should initialize with empty sources', async () => {
      await manager.init();
      const sources = await manager.getAll();
      expect(sources).toEqual([]);
    });
  });

  describe('add', () => {
    it('should add a new source', async () => {
      const source = await manager.add({
        name: 'Awesome Claude Prompts',
        type: 'github',
        url: 'https://github.com/langgptai/awesome-claude-prompts',
      });

      expect(source.id).toBe('awesome-claude-prompts');
      expect(source.name).toBe('Awesome Claude Prompts');
      expect(source.type).toBe('github');
      expect(source.enabled).toBe(true);
      expect(source.added_at).toBeDefined();
    });

    it('should throw if source with same ID exists', async () => {
      await manager.add({
        name: 'Test Source',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      await expect(
        manager.add({
          name: 'Test Source',
          type: 'github',
          url: 'https://github.com/test/test2',
        })
      ).rejects.toThrow('already exists');
    });

    it('should add source with options', async () => {
      const source = await manager.add({
        name: 'GitHub Source',
        type: 'github',
        url: 'https://github.com/test/repo',
        options: {
          branch: 'main',
          path: 'prompts/',
        },
      });

      expect(source.options).toEqual({
        branch: 'main',
        path: 'prompts/',
      });
    });

    it('should add disabled source', async () => {
      const source = await manager.add({
        name: 'Disabled Source',
        type: 'github',
        url: 'https://github.com/test/repo',
        enabled: false,
      });

      expect(source.enabled).toBe(false);
    });
  });

  describe('get', () => {
    it('should get source by ID', async () => {
      await manager.add({
        name: 'Test Source',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      const source = await manager.get('test-source');
      expect(source).not.toBeNull();
      expect(source?.name).toBe('Test Source');
    });

    it('should return null for non-existent source', async () => {
      await manager.init();
      const source = await manager.get('non-existent');
      expect(source).toBeNull();
    });
  });

  describe('getAll', () => {
    it('should return all sources', async () => {
      await manager.add({
        name: 'Source 1',
        type: 'github',
        url: 'https://github.com/test/1',
      });
      await manager.add({
        name: 'Source 2',
        type: 'github',
        url: 'https://github.com/test/2',
      });

      const sources = await manager.getAll();
      expect(sources).toHaveLength(2);
    });
  });

  describe('getEnabled', () => {
    it('should return only enabled sources', async () => {
      await manager.add({
        name: 'Enabled Source',
        type: 'github',
        url: 'https://github.com/test/enabled',
        enabled: true,
      });
      await manager.add({
        name: 'Disabled Source',
        type: 'github',
        url: 'https://github.com/test/disabled',
        enabled: false,
      });

      const enabled = await manager.getEnabled();
      expect(enabled).toHaveLength(1);
      expect(enabled[0].name).toBe('Enabled Source');
    });
  });

  describe('update', () => {
    it('should update source properties', async () => {
      await manager.add({
        name: 'Original Name',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      const updated = await manager.update('original-name', {
        name: 'Updated Name',
        enabled: false,
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.enabled).toBe(false);
    });

    it('should throw for non-existent source', async () => {
      await manager.init();
      await expect(
        manager.update('non-existent', { name: 'New Name' })
      ).rejects.toThrow('not found');
    });
  });

  describe('remove', () => {
    it('should remove a source', async () => {
      await manager.add({
        name: 'To Remove',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      await manager.remove('to-remove');
      const source = await manager.get('to-remove');
      expect(source).toBeNull();
    });

    it('should throw for non-existent source', async () => {
      await manager.init();
      await expect(manager.remove('non-existent')).rejects.toThrow('not found');
    });
  });

  describe('exists', () => {
    it('should return true for existing source', async () => {
      await manager.add({
        name: 'Existing',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      expect(await manager.exists('existing')).toBe(true);
    });

    it('should return false for non-existing source', async () => {
      await manager.init();
      expect(await manager.exists('non-existent')).toBe(false);
    });
  });

  describe('enable/disable', () => {
    it('should enable a source', async () => {
      await manager.add({
        name: 'Test',
        type: 'github',
        url: 'https://github.com/test/test',
        enabled: false,
      });

      await manager.enable('test');
      const source = await manager.get('test');
      expect(source?.enabled).toBe(true);
    });

    it('should disable a source', async () => {
      await manager.add({
        name: 'Test',
        type: 'github',
        url: 'https://github.com/test/test',
        enabled: true,
      });

      await manager.disable('test');
      const source = await manager.get('test');
      expect(source?.enabled).toBe(false);
    });
  });

  describe('persistence', () => {
    it('should persist sources across instances', async () => {
      await manager.add({
        name: 'Persistent Source',
        type: 'github',
        url: 'https://github.com/test/test',
      });

      // Create a new manager instance
      const newManager = new SourceManager();
      await newManager.init();

      const sources = await newManager.getAll();
      expect(sources).toHaveLength(1);
      expect(sources[0].name).toBe('Persistent Source');
    });
  });
});
