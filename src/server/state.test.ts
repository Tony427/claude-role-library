import { describe, it, expect, beforeEach } from 'bun:test';
import { serverState } from './state.js';
import type { Role } from '../schemas/role.js';

describe('ServerState', () => {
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
    },
  };

  beforeEach(() => {
    serverState.clearActiveRole();
  });

  describe('activeRole', () => {
    it('should return null when no role is active', () => {
      expect(serverState.activeRole).toBeNull();
    });

    it('should return the active role when set', () => {
      serverState.setActiveRole(mockRole);
      expect(serverState.activeRole).toEqual(mockRole);
    });
  });

  describe('setActiveRole', () => {
    it('should set the active role', () => {
      serverState.setActiveRole(mockRole);
      expect(serverState.activeRole).toEqual(mockRole);
    });

    it('should allow setting role to null', () => {
      serverState.setActiveRole(mockRole);
      serverState.setActiveRole(null);
      expect(serverState.activeRole).toBeNull();
    });

    it('should replace existing active role', () => {
      const anotherRole: Role = {
        ...mockRole,
        metadata: { ...mockRole.metadata, id: 'another-role', name: 'Another Role' },
      };

      serverState.setActiveRole(mockRole);
      serverState.setActiveRole(anotherRole);
      expect(serverState.activeRole?.metadata.id).toBe('another-role');
    });
  });

  describe('clearActiveRole', () => {
    it('should clear the active role', () => {
      serverState.setActiveRole(mockRole);
      serverState.clearActiveRole();
      expect(serverState.activeRole).toBeNull();
    });

    it('should be safe to call when no role is active', () => {
      expect(() => serverState.clearActiveRole()).not.toThrow();
      expect(serverState.activeRole).toBeNull();
    });
  });

  describe('hasActiveRole', () => {
    it('should return false when no role is active', () => {
      expect(serverState.hasActiveRole()).toBe(false);
    });

    it('should return true when a role is active', () => {
      serverState.setActiveRole(mockRole);
      expect(serverState.hasActiveRole()).toBe(true);
    });

    it('should return false after clearing the role', () => {
      serverState.setActiveRole(mockRole);
      serverState.clearActiveRole();
      expect(serverState.hasActiveRole()).toBe(false);
    });
  });
});
