import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import {
  buildSourceIndex,
  buildAllSourceIndexes,
  type IndexProgress,
  type IndexResult,
} from './indexing.js';
import { sourceManager } from '../source-manager.js';
import { indexManager } from '../index-manager.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('Indexing', () => {
  let testDir: string;
  let originalEnv: string | undefined;

  beforeEach(async () => {
    // Create a temp directory for testing
    testDir = path.join(os.tmpdir(), `claude-role-library-indexing-test-${Date.now()}`);
    await fs.mkdir(testDir, { recursive: true });

    // Set XDG_CONFIG_HOME to our test directory
    originalEnv = process.env.XDG_CONFIG_HOME;
    process.env.XDG_CONFIG_HOME = testDir;

    // Reset singleton state by reinitializing
    // @ts-ignore - accessing private for testing
    sourceManager.initialized = false;
    // @ts-ignore
    sourceManager.sources = null;
    // @ts-ignore
    indexManager.initialized = false;
    // @ts-ignore
    indexManager.indexFile = null;
    indexManager.resetSessionState();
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

  describe('buildSourceIndex', () => {
    it('should return error for non-existent source', async () => {
      const result = await buildSourceIndex('non-existent');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('not found');
    });

    it('should return error for non-GitHub source', async () => {
      await sourceManager.add({
        name: 'URL Source',
        type: 'url',
        url: 'https://example.com/prompts',
      });

      const result = await buildSourceIndex('url-source');
      
      expect(result.success).toBe(false);
      expect(result.error).toContain('Only GitHub');
    });

    it('should call progress callback with listing phase', async () => {
      await sourceManager.add({
        name: 'Test Repo',
        type: 'github',
        url: 'https://github.com/test/repo',
      });

      const progressCalls: IndexProgress[] = [];
      
      // This will fail due to network, but progress should still be called
      await buildSourceIndex('test-repo', (progress) => {
        progressCalls.push(progress);
      });

      // Listing phase should be called at minimum
      expect(progressCalls.length).toBeGreaterThan(0);
      expect(progressCalls[0].phase).toBe('listing');
      expect(progressCalls[0].sourceName).toBe('Test Repo');
    });
  });

  describe('buildAllSourceIndexes', () => {
    it('should return empty array when no sources configured', async () => {
      const results = await buildAllSourceIndexes();
      expect(results).toHaveLength(0);
    });

    it('should process multiple enabled sources', async () => {
      await sourceManager.add({
        name: 'Source 1',
        type: 'github',
        url: 'https://github.com/test/repo1',
      });
      await sourceManager.add({
        name: 'Source 2',
        type: 'github',
        url: 'https://github.com/test/repo2',
      });

      const results = await buildAllSourceIndexes();
      
      // Both should be attempted (will fail due to network but results returned)
      expect(results).toHaveLength(2);
    });

    it('should skip disabled sources', async () => {
      await sourceManager.add({
        name: 'Enabled Source',
        type: 'github',
        url: 'https://github.com/test/enabled',
        enabled: true,
      });
      await sourceManager.add({
        name: 'Disabled Source',
        type: 'github',
        url: 'https://github.com/test/disabled',
        enabled: false,
      });

      const results = await buildAllSourceIndexes();
      
      // Only enabled source should be processed
      expect(results).toHaveLength(1);
      expect(results[0].sourceName).toBe('Enabled Source');
    });
  });

  describe('IndexProgress', () => {
    it('should have correct structure', () => {
      const progress: IndexProgress = {
        phase: 'fetching',
        sourceId: 'test',
        sourceName: 'Test Source',
        current: 5,
        total: 10,
        currentFile: 'test.md',
        message: 'Progress 5/10: test.md',
      };

      expect(progress.phase).toBe('fetching');
      expect(progress.current).toBe(5);
      expect(progress.total).toBe(10);
    });
  });

  describe('IndexResult', () => {
    it('should have correct structure for success', () => {
      const result: IndexResult = {
        success: true,
        sourceId: 'test',
        sourceName: 'Test Source',
        totalIndexed: 50,
        newCount: 5,
        message: 'Successfully indexed 50 roles',
      };

      expect(result.success).toBe(true);
      expect(result.totalIndexed).toBe(50);
      expect(result.newCount).toBe(5);
    });

    it('should have correct structure for error', () => {
      const result: IndexResult = {
        success: false,
        sourceId: 'test',
        sourceName: 'Test Source',
        totalIndexed: 0,
        newCount: 0,
        message: 'Failed to index',
        error: 'Network error',
      };

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });
});
