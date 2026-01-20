import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import { IndexManager, getIndexPath } from './index-manager.js';
import type { SourceIndex, IndexedRole } from '../schemas/source-index.js';
import * as fs from 'fs/promises';
import * as path from 'path';
import * as os from 'os';

describe('IndexManager', () => {
  let manager: IndexManager;
  let testDir: string;
  let originalEnv: string | undefined;

  beforeEach(async () => {
    // Create a temp directory for testing
    testDir = path.join(os.tmpdir(), `claude-role-library-index-test-${Date.now()}`);
    await fs.mkdir(testDir, { recursive: true });

    // Set XDG_CONFIG_HOME to our test directory
    originalEnv = process.env.XDG_CONFIG_HOME;
    process.env.XDG_CONFIG_HOME = testDir;

    // Create a fresh manager instance
    manager = new IndexManager();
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
    it('should initialize with empty index', async () => {
      await manager.init();
      const index = await manager.getIndex();
      expect(index.sources).toEqual({});
    });
  });

  describe('setSourceIndex / getSourceIndex', () => {
    it('should set and get a source index', async () => {
      const sourceIndex: SourceIndex = {
        source_id: 'test-source',
        source_name: 'Test Source',
        source_url: 'https://github.com/test/repo',
        indexed_at: new Date().toISOString(),
        total_count: 2,
        roles: [
          {
            file_name: 'role1.md',
            name: 'Role 1',
            description: 'Description 1',
            tags: ['tag1'],
            url: 'https://example.com/role1.md',
          },
          {
            file_name: 'role2.md',
            name: 'Role 2',
            tags: [],
            url: 'https://example.com/role2.md',
          },
        ],
      };

      await manager.setSourceIndex('test-source', sourceIndex);
      const retrieved = await manager.getSourceIndex('test-source');

      expect(retrieved).not.toBeNull();
      expect(retrieved!.source_name).toBe('Test Source');
      expect(retrieved!.roles).toHaveLength(2);
    });

    it('should return null for non-existent source', async () => {
      await manager.init();
      const retrieved = await manager.getSourceIndex('non-existent');
      expect(retrieved).toBeNull();
    });
  });

  describe('removeSourceIndex', () => {
    it('should remove a source index', async () => {
      const sourceIndex: SourceIndex = {
        source_id: 'to-remove',
        source_name: 'To Remove',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      };

      await manager.setSourceIndex('to-remove', sourceIndex);
      expect(await manager.getSourceIndex('to-remove')).not.toBeNull();

      await manager.removeSourceIndex('to-remove');
      expect(await manager.getSourceIndex('to-remove')).toBeNull();
    });
  });

  describe('isSourceExpired', () => {
    it('should return true for non-existent source', async () => {
      await manager.init();
      const expired = await manager.isSourceExpired('non-existent');
      expect(expired).toBe(true);
    });

    it('should return true for old index', async () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 31);

      const sourceIndex: SourceIndex = {
        source_id: 'old-source',
        source_name: 'Old Source',
        source_url: 'https://example.com',
        indexed_at: oldDate.toISOString(),
        total_count: 0,
        roles: [],
      };

      await manager.setSourceIndex('old-source', sourceIndex);
      const expired = await manager.isSourceExpired('old-source', 30);
      expect(expired).toBe(true);
    });

    it('should return false for fresh index', async () => {
      const sourceIndex: SourceIndex = {
        source_id: 'fresh-source',
        source_name: 'Fresh Source',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      };

      await manager.setSourceIndex('fresh-source', sourceIndex);
      const expired = await manager.isSourceExpired('fresh-source', 30);
      expect(expired).toBe(false);
    });
  });

  describe('getSourceAgeDays', () => {
    it('should return null for non-existent source', async () => {
      await manager.init();
      const age = await manager.getSourceAgeDays('non-existent');
      expect(age).toBeNull();
    });

    it('should return 0 for fresh index', async () => {
      const sourceIndex: SourceIndex = {
        source_id: 'fresh',
        source_name: 'Fresh',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      };

      await manager.setSourceIndex('fresh', sourceIndex);
      const age = await manager.getSourceAgeDays('fresh');
      expect(age).toBe(0);
    });
  });

  describe('session state', () => {
    it('should track asked sources in session', () => {
      expect(manager.hasAskedInSession('test')).toBe(false);
      manager.markAskedInSession('test');
      expect(manager.hasAskedInSession('test')).toBe(true);
    });

    it('should reset session state', () => {
      manager.markAskedInSession('test');
      expect(manager.hasAskedInSession('test')).toBe(true);
      manager.resetSessionState();
      expect(manager.hasAskedInSession('test')).toBe(false);
    });
  });

  describe('getExpiredSourcesToAsk', () => {
    it('should return expired sources not yet asked', async () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 31);

      await manager.setSourceIndex('expired1', {
        source_id: 'expired1',
        source_name: 'Expired 1',
        source_url: 'https://example.com',
        indexed_at: oldDate.toISOString(),
        total_count: 0,
        roles: [],
      });

      await manager.setSourceIndex('fresh', {
        source_id: 'fresh',
        source_name: 'Fresh',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      });

      const expired = await manager.getExpiredSourcesToAsk(30);
      expect(expired).toContain('expired1');
      expect(expired).not.toContain('fresh');
    });

    it('should not return sources already asked in session', async () => {
      const oldDate = new Date();
      oldDate.setDate(oldDate.getDate() - 31);

      await manager.setSourceIndex('expired', {
        source_id: 'expired',
        source_name: 'Expired',
        source_url: 'https://example.com',
        indexed_at: oldDate.toISOString(),
        total_count: 0,
        roles: [],
      });

      manager.markAskedInSession('expired');
      const expired = await manager.getExpiredSourcesToAsk(30);
      expect(expired).not.toContain('expired');
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      await manager.setSourceIndex('test-source', {
        source_id: 'test-source',
        source_name: 'Test Source',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 3,
        roles: [
          {
            file_name: 'code-reviewer.md',
            name: 'Code Reviewer',
            description: 'An expert code reviewer',
            tags: ['development', 'code-review'],
            category: 'Development',
            url: 'https://example.com/code-reviewer.md',
          },
          {
            file_name: 'writer.md',
            name: 'Technical Writer',
            description: 'A professional technical writer',
            tags: ['writing', 'documentation'],
            category: 'Writing',
            url: 'https://example.com/writer.md',
          },
          {
            file_name: 'security-expert.md',
            name: 'Security Expert',
            description: 'Security code analysis expert',
            tags: ['security', 'code-review'],
            url: 'https://example.com/security-expert.md',
          },
        ],
      });
    });

    it('should find roles by name', async () => {
      const results = await manager.search('Code Reviewer', new Set());
      expect(results).toHaveLength(1);
      expect(results[0].role.name).toBe('Code Reviewer');
    });

    it('should find roles by description', async () => {
      const results = await manager.search('technical writer', new Set());
      expect(results).toHaveLength(1);
      expect(results[0].role.name).toBe('Technical Writer');
    });

    it('should find roles by tag', async () => {
      const results = await manager.search('code-review', new Set());
      expect(results).toHaveLength(2);
    });

    it('should find roles by category', async () => {
      const results = await manager.search('development', new Set());
      expect(results).toHaveLength(1);
      expect(results[0].role.name).toBe('Code Reviewer');
    });

    it('should find roles by file name', async () => {
      const results = await manager.search('security-expert', new Set());
      expect(results).toHaveLength(1);
      expect(results[0].role.name).toBe('Security Expert');
    });

    it('should mark imported roles correctly', async () => {
      const importedIds = new Set(['code-reviewer']);
      const results = await manager.search('code', new Set(importedIds));
      
      const codeReviewer = results.find(r => r.role.file_name === 'code-reviewer.md');
      expect(codeReviewer?.isImported).toBe(true);
    });

    it('should return empty array for no matches', async () => {
      const results = await manager.search('nonexistent', new Set());
      expect(results).toHaveLength(0);
    });

    it('should include source info in results', async () => {
      const results = await manager.search('Code', new Set());
      expect(results[0].sourceId).toBe('test-source');
      expect(results[0].sourceName).toBe('Test Source');
    });
  });

  describe('getRolesFromSource', () => {
    it('should return roles from a source', async () => {
      await manager.setSourceIndex('source1', {
        source_id: 'source1',
        source_name: 'Source 1',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 1,
        roles: [
          {
            file_name: 'role.md',
            url: 'https://example.com/role.md',
            tags: [],
          },
        ],
      });

      const roles = await manager.getRolesFromSource('source1');
      expect(roles).toHaveLength(1);
    });

    it('should return empty array for non-existent source', async () => {
      await manager.init();
      const roles = await manager.getRolesFromSource('non-existent');
      expect(roles).toHaveLength(0);
    });
  });

  describe('getTotalIndexedCount', () => {
    it('should return total count across all sources', async () => {
      await manager.setSourceIndex('source1', {
        source_id: 'source1',
        source_name: 'Source 1',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 10,
        roles: [],
      });

      await manager.setSourceIndex('source2', {
        source_id: 'source2',
        source_name: 'Source 2',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 5,
        roles: [],
      });

      const total = await manager.getTotalIndexedCount();
      expect(total).toBe(15);
    });
  });

  describe('getIndexedSourceIds', () => {
    it('should return all indexed source IDs', async () => {
      await manager.setSourceIndex('source1', {
        source_id: 'source1',
        source_name: 'Source 1',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      });

      await manager.setSourceIndex('source2', {
        source_id: 'source2',
        source_name: 'Source 2',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 0,
        roles: [],
      });

      const ids = await manager.getIndexedSourceIds();
      expect(ids).toContain('source1');
      expect(ids).toContain('source2');
      expect(ids).toHaveLength(2);
    });
  });

  describe('persistence', () => {
    it('should persist index across instances', async () => {
      await manager.setSourceIndex('persistent', {
        source_id: 'persistent',
        source_name: 'Persistent Source',
        source_url: 'https://example.com',
        indexed_at: new Date().toISOString(),
        total_count: 1,
        roles: [
          {
            file_name: 'test.md',
            name: 'Test Role',
            url: 'https://example.com/test.md',
            tags: [],
          },
        ],
      });

      // Create a new manager instance
      const newManager = new IndexManager();
      const sourceIndex = await newManager.getSourceIndex('persistent');

      expect(sourceIndex).not.toBeNull();
      expect(sourceIndex!.source_name).toBe('Persistent Source');
      expect(sourceIndex!.roles).toHaveLength(1);
    });
  });
});
