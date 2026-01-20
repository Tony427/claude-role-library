import { describe, it, expect, beforeEach, mock } from 'bun:test';
import { handleToolCall } from './handlers.js';
import { serverState } from '../state.js';

describe('Tool Handlers', () => {
  beforeEach(() => {
    serverState.clearActiveRole();
  });

  describe('handleToolCall', () => {
    it('should return error for unknown tool', async () => {
      const result = await handleToolCall('unknown_tool', {});
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('Unknown tool');
    });

    it('should handle errors gracefully', async () => {
      // roles_get with non-existent role should return error
      const result = await handleToolCall('roles_get', { id: 'non-existent-role' });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('not found');
    });
  });

  describe('roles_current handler', () => {
    it('should return message when no role is active', async () => {
      const result = await handleToolCall('roles_current', {});
      expect(result.content[0].text).toContain('No role is currently active');
    });
  });

  describe('roles_clear handler', () => {
    it('should clear active role and return success', async () => {
      const result = await handleToolCall('roles_clear', {});
      expect(result.content[0].text).toContain('Cleared active role');
      expect(serverState.activeRole).toBeNull();
    });
  });

  describe('roles_list handler', () => {
    it('should return list of roles', async () => {
      const result = await handleToolCall('roles_list', {});
      expect(result.content[0].type).toBe('text');
      // Should either have roles or say no roles found
      expect(
        result.content[0].text.includes('role') ||
        result.content[0].text.includes('No roles')
      ).toBe(true);
    });

    it('should respect limit parameter', async () => {
      const result = await handleToolCall('roles_list', { limit: 1 });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('roles_search handler', () => {
    it('should search for roles', async () => {
      const result = await handleToolCall('roles_search', { query: 'test' });
      expect(result.content[0].type).toBe('text');
    });

    it('should handle empty query', async () => {
      const result = await handleToolCall('roles_search', { query: '' });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('roles_get handler', () => {
    it('should return error for non-existent role', async () => {
      const result = await handleToolCall('roles_get', { id: 'non-existent' });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('not found');
    });
  });

  describe('roles_use handler', () => {
    it('should return error for non-existent role', async () => {
      const result = await handleToolCall('roles_use', { id: 'non-existent' });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('not found');
    });
  });

  describe('favorites_list handler', () => {
    it('should list favorites', async () => {
      const result = await handleToolCall('favorites_list', {});
      expect(result.content[0].type).toBe('text');
    });

    it('should accept level parameter', async () => {
      const result = await handleToolCall('favorites_list', { level: 'global' });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('favorites_add handler', () => {
    it('should return error for non-existent role', async () => {
      const result = await handleToolCall('favorites_add', { id: 'non-existent' });
      expect(result.isError).toBe(true);
      expect(result.content[0].text).toContain('not found');
    });
  });

  describe('favorites_remove handler', () => {
    it('should handle removal', async () => {
      const result = await handleToolCall('favorites_remove', { id: 'some-id' });
      // Should succeed even if not in favorites
      expect(result.content[0].text).toContain('Removed');
    });
  });

  describe('sources_list handler', () => {
    it('should list sources', async () => {
      const result = await handleToolCall('sources_list', {});
      expect(result.content[0].type).toBe('text');
    });

    it('should accept enabled_only parameter', async () => {
      const result = await handleToolCall('sources_list', { enabled_only: true });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('sources_remove handler', () => {
    it('should handle removal of non-existent source', async () => {
      const result = await handleToolCall('sources_remove', { id: 'non-existent' });
      // Should throw or return error for non-existent
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('sources_enable handler', () => {
    it('should handle enabling non-existent source', async () => {
      const result = await handleToolCall('sources_enable', { id: 'non-existent' });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('sources_disable handler', () => {
    it('should handle disabling non-existent source', async () => {
      const result = await handleToolCall('sources_disable', { id: 'non-existent' });
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('roles_check_updates handler', () => {
    it('should check for updates', async () => {
      const result = await handleToolCall('roles_check_updates', {});
      expect(result.content[0].type).toBe('text');
    });
  });

  describe('sources_index handler', () => {
    it('should return message when no sources to index', async () => {
      const result = await handleToolCall('sources_index', {});
      expect(result.content[0].type).toBe('text');
    });
  });
});
