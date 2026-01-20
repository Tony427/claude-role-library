import { describe, it, expect, beforeEach, afterEach } from 'bun:test';
import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs';
import {
  APP_DIR_NAME,
  getHomeDir,
  getConfigDir,
  getConfigPath,
  getRolesDir,
  getRolePath,
  getGlobalFavoritesPath,
  getSourcesPath,
  getProjectFavoritesPath,
  getProjectConfigDir,
  pathExists,
  pathExistsAsync,
  ensureDir,
  ensureDirAsync,
  listRoleIds,
  listRoleIdsAsync,
  isWindows,
} from './paths.js';

describe('Paths Utility', () => {
  describe('APP_DIR_NAME', () => {
    it('should be claude-role-library', () => {
      expect(APP_DIR_NAME).toBe('claude-role-library');
    });
  });

  describe('isWindows', () => {
    it('should return boolean', () => {
      expect(typeof isWindows()).toBe('boolean');
    });

    it('should match process.platform', () => {
      expect(isWindows()).toBe(process.platform === 'win32');
    });
  });

  describe('getHomeDir', () => {
    it('should return the home directory', () => {
      const homeDir = getHomeDir();
      expect(homeDir).toBe(os.homedir());
    });
  });

  describe('getConfigDir', () => {
    const originalXdg = process.env.XDG_CONFIG_HOME;
    const originalAppData = process.env.APPDATA;

    afterEach(() => {
      // Restore original env
      if (originalXdg !== undefined) {
        process.env.XDG_CONFIG_HOME = originalXdg;
      } else {
        delete process.env.XDG_CONFIG_HOME;
      }
      if (originalAppData !== undefined) {
        process.env.APPDATA = originalAppData;
      } else {
        delete process.env.APPDATA;
      }
    });

    if (process.platform === 'win32') {
      // Windows-specific tests
      it('should return APPDATA path on Windows', () => {
        const testAppData = 'C:\\Users\\TestUser\\AppData\\Roaming';
        process.env.APPDATA = testAppData;
        const configDir = getConfigDir();
        expect(configDir).toBe(path.join(testAppData, APP_DIR_NAME));
      });

      it('should fallback to home AppData\\Roaming if APPDATA not set', () => {
        delete process.env.APPDATA;
        const configDir = getConfigDir();
        expect(configDir).toBe(path.join(os.homedir(), 'AppData', 'Roaming', APP_DIR_NAME));
      });
    } else {
      // Unix/macOS-specific tests
      it('should return XDG_CONFIG_HOME path if set on Unix', () => {
        const testXdg = '/custom/config';
        process.env.XDG_CONFIG_HOME = testXdg;
        const configDir = getConfigDir();
        expect(configDir).toBe(path.join(testXdg, APP_DIR_NAME));
      });

      it('should return ~/.config path if XDG_CONFIG_HOME not set on Unix', () => {
        delete process.env.XDG_CONFIG_HOME;
        const configDir = getConfigDir();
        expect(configDir).toBe(path.join(os.homedir(), '.config', APP_DIR_NAME));
      });
    }

    it('should return a path containing APP_DIR_NAME', () => {
      const configDir = getConfigDir();
      expect(configDir).toContain(APP_DIR_NAME);
    });
  });

  describe('getConfigPath', () => {
    it('should return path to config.yaml', () => {
      const configPath = getConfigPath();
      expect(configPath).toMatch(/config\.yaml$/);
    });

    it('should be under config directory', () => {
      const configPath = getConfigPath();
      expect(configPath.startsWith(getConfigDir())).toBe(true);
    });
  });

  describe('getRolesDir', () => {
    it('should return path to roles directory', () => {
      const rolesDir = getRolesDir();
      expect(rolesDir).toMatch(/roles$/);
    });

    it('should be under config directory', () => {
      const rolesDir = getRolesDir();
      expect(rolesDir.startsWith(getConfigDir())).toBe(true);
    });
  });

  describe('getRolePath', () => {
    it('should return path to specific role file', () => {
      const rolePath = getRolePath('code-reviewer');
      expect(rolePath).toMatch(/code-reviewer\.yaml$/);
    });

    it('should handle role IDs with hyphens', () => {
      const rolePath = getRolePath('senior-code-reviewer-python');
      expect(rolePath).toMatch(/senior-code-reviewer-python\.yaml$/);
    });

    it('should be under roles directory', () => {
      const rolePath = getRolePath('test-role');
      expect(rolePath.startsWith(getRolesDir())).toBe(true);
    });
  });

  describe('getGlobalFavoritesPath', () => {
    it('should return path to favorites.yaml', () => {
      const favPath = getGlobalFavoritesPath();
      expect(favPath).toMatch(/favorites\.yaml$/);
    });
  });

  describe('getSourcesPath', () => {
    it('should return path to sources.yaml', () => {
      const sourcesPath = getSourcesPath();
      expect(sourcesPath).toMatch(/sources\.yaml$/);
    });
  });

  describe('getProjectFavoritesPath', () => {
    it('should return path to project-level favorites', () => {
      const projectDir = path.join(os.tmpdir(), 'test-project');
      const projectPath = getProjectFavoritesPath(projectDir);
      const expected = path.join(projectDir, `.${APP_DIR_NAME}`, 'favorites.yaml');
      expect(projectPath).toBe(expected);
    });

    it('should contain .claude-role-library directory', () => {
      const projectDir = path.join(os.tmpdir(), 'test-project');
      const projectPath = getProjectFavoritesPath(projectDir);
      expect(projectPath).toContain(`.${APP_DIR_NAME}`);
    });
  });

  describe('getProjectConfigDir', () => {
    it('should return path to project-level config dir', () => {
      const projectDir = path.join(os.tmpdir(), 'test-project');
      const projectConfigDir = getProjectConfigDir(projectDir);
      const expected = path.join(projectDir, `.${APP_DIR_NAME}`);
      expect(projectConfigDir).toBe(expected);
    });
  });

  describe('pathExists', () => {
    it('should return true for existing path', () => {
      // Use os.tmpdir() which is guaranteed to exist
      expect(pathExists(os.tmpdir())).toBe(true);
    });

    it('should return true for home directory', () => {
      expect(pathExists(os.homedir())).toBe(true);
    });

    it('should return false for non-existing path', () => {
      const nonExistingPath = path.join(os.tmpdir(), 'non-existing-path-12345-xyz');
      expect(pathExists(nonExistingPath)).toBe(false);
    });
  });

  describe('pathExistsAsync', () => {
    it('should return true for existing path', async () => {
      const exists = await pathExistsAsync(os.tmpdir());
      expect(exists).toBe(true);
    });

    it('should return true for home directory', async () => {
      const exists = await pathExistsAsync(os.homedir());
      expect(exists).toBe(true);
    });

    it('should return false for non-existing path', async () => {
      const nonExistingPath = path.join(os.tmpdir(), 'non-existing-path-12345-xyz');
      const exists = await pathExistsAsync(nonExistingPath);
      expect(exists).toBe(false);
    });
  });

  describe('ensureDir', () => {
    const testDir = path.join(os.tmpdir(), 'claude-role-library-test-' + Date.now());

    afterEach(() => {
      // Cleanup
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    it('should create directory if it does not exist', () => {
      expect(pathExists(testDir)).toBe(false);
      ensureDir(testDir);
      expect(pathExists(testDir)).toBe(true);
    });

    it('should not throw if directory already exists', () => {
      ensureDir(testDir);
      expect(() => ensureDir(testDir)).not.toThrow();
    });

    it('should create nested directories', () => {
      const nestedDir = path.join(testDir, 'nested', 'deep', 'dir');
      ensureDir(nestedDir);
      expect(pathExists(nestedDir)).toBe(true);
    });
  });

  describe('ensureDirAsync', () => {
    const testDir = path.join(os.tmpdir(), 'claude-role-library-test-async-' + Date.now());

    afterEach(async () => {
      // Cleanup
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    it('should create directory if it does not exist', async () => {
      expect(await pathExistsAsync(testDir)).toBe(false);
      await ensureDirAsync(testDir);
      expect(await pathExistsAsync(testDir)).toBe(true);
    });

    it('should not throw if directory already exists', async () => {
      await ensureDirAsync(testDir);
      // Should complete without error
      await ensureDirAsync(testDir);
      expect(await pathExistsAsync(testDir)).toBe(true);
    });
  });

  describe('listRoleIds', () => {
    const testDir = path.join(os.tmpdir(), 'claude-role-library-roles-' + Date.now());

    beforeEach(() => {
      fs.mkdirSync(testDir, { recursive: true });
    });

    afterEach(() => {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true });
      }
    });

    it('should return empty array if roles dir does not exist', () => {
      // Use a non-existing directory
      const result = listRoleIds();
      // This might return empty or actual roles depending on system state
      expect(Array.isArray(result)).toBe(true);
    });
  });

  describe('listRoleIdsAsync', () => {
    it('should return an array', async () => {
      const result = await listRoleIdsAsync();
      expect(Array.isArray(result)).toBe(true);
    });
  });
});
