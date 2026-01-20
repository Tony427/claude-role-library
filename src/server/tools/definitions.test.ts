import { describe, it, expect } from 'bun:test';
import {
  allTools,
  roleTools,
  favoriteTools,
  sourceTools,
  syncTools,
} from './definitions.js';

describe('Tool Definitions', () => {
  describe('allTools', () => {
    it('should contain all tools from sub-arrays', () => {
      const expectedCount = roleTools.length + favoriteTools.length + sourceTools.length + syncTools.length;
      expect(allTools.length).toBe(expectedCount);
    });

    it('should have unique tool names', () => {
      const names = allTools.map(t => t.name);
      const uniqueNames = new Set(names);
      expect(uniqueNames.size).toBe(names.length);
    });

    it('should have valid tool structure', () => {
      for (const tool of allTools) {
        expect(tool.name).toBeDefined();
        expect(typeof tool.name).toBe('string');
        expect(tool.description).toBeDefined();
        expect(typeof tool.description).toBe('string');
        expect(tool.inputSchema).toBeDefined();
        expect(tool.inputSchema.type).toBe('object');
      }
    });
  });

  describe('roleTools', () => {
    it('should contain role management tools', () => {
      const names = roleTools.map(t => t.name);
      expect(names).toContain('roles_list');
      expect(names).toContain('roles_search');
      expect(names).toContain('roles_get');
      expect(names).toContain('roles_use');
      expect(names).toContain('roles_add');
      expect(names).toContain('roles_remove');
      expect(names).toContain('roles_current');
      expect(names).toContain('roles_clear');
    });

    it('roles_search should require query parameter', () => {
      const searchTool = roleTools.find(t => t.name === 'roles_search');
      expect(searchTool?.inputSchema.required).toContain('query');
    });

    it('roles_add should require name and role_prompt', () => {
      const addTool = roleTools.find(t => t.name === 'roles_add');
      expect(addTool?.inputSchema.required).toContain('name');
      expect(addTool?.inputSchema.required).toContain('role_prompt');
    });
  });

  describe('favoriteTools', () => {
    it('should contain favorite management tools', () => {
      const names = favoriteTools.map(t => t.name);
      expect(names).toContain('favorites_list');
      expect(names).toContain('favorites_add');
      expect(names).toContain('favorites_remove');
    });

    it('favorites_add should require id parameter', () => {
      const addTool = favoriteTools.find(t => t.name === 'favorites_add');
      expect(addTool?.inputSchema.required).toContain('id');
    });

    it('favorites_list should have level enum', () => {
      const listTool = favoriteTools.find(t => t.name === 'favorites_list');
      const levelProp = listTool?.inputSchema.properties?.level as { enum?: string[] };
      expect(levelProp?.enum).toContain('global');
      expect(levelProp?.enum).toContain('project');
    });
  });

  describe('sourceTools', () => {
    it('should contain source management tools', () => {
      const names = sourceTools.map(t => t.name);
      expect(names).toContain('sources_list');
      expect(names).toContain('sources_add');
      expect(names).toContain('sources_remove');
      expect(names).toContain('sources_enable');
      expect(names).toContain('sources_disable');
      expect(names).toContain('sources_search');
    });

    it('sources_add should require name, type, and url', () => {
      const addTool = sourceTools.find(t => t.name === 'sources_add');
      expect(addTool?.inputSchema.required).toContain('name');
      expect(addTool?.inputSchema.required).toContain('type');
      expect(addTool?.inputSchema.required).toContain('url');
    });

    it('sources_add should have type enum', () => {
      const addTool = sourceTools.find(t => t.name === 'sources_add');
      const typeProp = addTool?.inputSchema.properties?.type as { enum?: string[] };
      expect(typeProp?.enum).toContain('github');
      expect(typeProp?.enum).toContain('url');
    });
  });

  describe('syncTools', () => {
    it('should contain sync tools', () => {
      const names = syncTools.map(t => t.name);
      expect(names).toContain('roles_import');
      expect(names).toContain('roles_check_updates');
      expect(names).toContain('roles_sync');
      expect(names).toContain('sources_import_all');
      expect(names).toContain('sources_index');
    });

    it('roles_import should require url parameter', () => {
      const importTool = syncTools.find(t => t.name === 'roles_import');
      expect(importTool?.inputSchema.required).toContain('url');
    });

    it('roles_sync should require role_id parameter', () => {
      const syncTool = syncTools.find(t => t.name === 'roles_sync');
      expect(syncTool?.inputSchema.required).toContain('role_id');
    });

    it('sources_import_all should require source_id parameter', () => {
      const importAllTool = syncTools.find(t => t.name === 'sources_import_all');
      expect(importAllTool?.inputSchema.required).toContain('source_id');
    });
  });
});
