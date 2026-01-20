import { describe, it, expect, beforeEach } from 'bun:test';
import { resources, readResource } from './resources.js';
import { serverState } from './state.js';
import type { Role } from '../schemas/role.js';

describe('Resources', () => {
  const mockRole: Role = {
    schema_version: '1.0',
    metadata: {
      id: 'test-role',
      name: 'Test Role',
      description: 'A test role',
      tags: ['test'],
      created_at: '2025-01-20T00:00:00Z',
      updated_at: '2025-01-20T00:00:00Z',
    },
    prompt: {
      role: 'You are a test assistant.',
      context: 'This is test context.',
      constraints: ['Be helpful', 'Be concise'],
    },
  };

  beforeEach(() => {
    serverState.clearActiveRole();
  });

  describe('resources array', () => {
    it('should contain active-role resource', () => {
      expect(resources.length).toBeGreaterThan(0);
      const activeRoleResource = resources.find(r => r.uri === 'claude-role-library://active-role');
      expect(activeRoleResource).toBeDefined();
    });

    it('should have valid resource structure', () => {
      for (const resource of resources) {
        expect(resource.uri).toBeDefined();
        expect(typeof resource.uri).toBe('string');
        expect(resource.name).toBeDefined();
        expect(typeof resource.name).toBe('string');
        expect(resource.mimeType).toBe('text/plain');
      }
    });
  });

  describe('readResource', () => {
    describe('active-role resource', () => {
      it('should return message when no role is active', async () => {
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents.length).toBe(1);
        expect(result.contents[0].text).toContain('No role is currently active');
      });

      it('should return composed prompt when role is active', async () => {
        serverState.setActiveRole(mockRole);
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents.length).toBe(1);
        expect(result.contents[0].text).toContain('You are a test assistant');
      });

      it('should include context in composed prompt', async () => {
        serverState.setActiveRole(mockRole);
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents[0].text).toContain('test context');
      });

      it('should include constraints in composed prompt', async () => {
        serverState.setActiveRole(mockRole);
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents[0].text).toContain('Be helpful');
        expect(result.contents[0].text).toContain('Be concise');
      });

      it('should have correct uri in response', async () => {
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents[0].uri).toBe('claude-role-library://active-role');
      });

      it('should have correct mimeType in response', async () => {
        const result = await readResource('claude-role-library://active-role');
        expect(result.contents[0].mimeType).toBe('text/plain');
      });
    });

    describe('unknown resource', () => {
      it('should throw error for unknown resource URI', async () => {
        await expect(readResource('claude-role-library://unknown')).rejects.toThrow('Unknown resource');
      });

      it('should throw error for invalid URI format', async () => {
        await expect(readResource('invalid://uri')).rejects.toThrow('Unknown resource');
      });
    });
  });
});
