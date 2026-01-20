import * as path from 'path';
import * as os from 'os';
import * as fs from 'fs';

/**
 * Base directory name for the application
 */
export const APP_DIR_NAME = 'claude-role-library';

/**
 * Check if running on Windows
 */
export function isWindows(): boolean {
  return process.platform === 'win32';
}

/**
 * Get the home directory
 */
export function getHomeDir(): string {
  return os.homedir();
}

/**
 * Get the config directory path
 * - Windows: Uses APPDATA if set, otherwise %USERPROFILE%\AppData\Roaming
 * - Unix/macOS: Uses XDG_CONFIG_HOME if set, otherwise ~/.config
 */
export function getConfigDir(): string {
  if (isWindows()) {
    // Windows: Use APPDATA (typically C:\Users\<user>\AppData\Roaming)
    const appData = process.env.APPDATA;
    if (appData) {
      return path.join(appData, APP_DIR_NAME);
    }
    // Fallback to home directory AppData\Roaming
    return path.join(getHomeDir(), 'AppData', 'Roaming', APP_DIR_NAME);
  }

  // Unix/macOS: Use XDG_CONFIG_HOME or ~/.config
  const xdgConfig = process.env.XDG_CONFIG_HOME;
  if (xdgConfig) {
    return path.join(xdgConfig, APP_DIR_NAME);
  }
  return path.join(getHomeDir(), '.config', APP_DIR_NAME);
}

/**
 * Get the path to the global config file
 */
export function getConfigPath(): string {
  return path.join(getConfigDir(), 'config.yaml');
}

/**
 * Get the path to the roles directory
 */
export function getRolesDir(): string {
  return path.join(getConfigDir(), 'roles');
}

/**
 * Get the path to a specific role file
 */
export function getRolePath(roleId: string): string {
  return path.join(getRolesDir(), `${roleId}.yaml`);
}

/**
 * Get the path to the global favorites file
 */
export function getGlobalFavoritesPath(): string {
  return path.join(getConfigDir(), 'favorites.yaml');
}

/**
 * Get the path to the sources file
 */
export function getSourcesPath(): string {
  return path.join(getConfigDir(), 'sources.yaml');
}

/**
 * Get the path to project-level favorites file
 */
export function getProjectFavoritesPath(projectDir: string): string {
  return path.join(projectDir, `.${APP_DIR_NAME}`, 'favorites.yaml');
}

/**
 * Get the project-level config directory
 */
export function getProjectConfigDir(projectDir: string): string {
  return path.join(projectDir, `.${APP_DIR_NAME}`);
}

/**
 * Check if a path exists
 */
export function pathExists(filePath: string): boolean {
  try {
    fs.accessSync(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a path exists (async)
 */
export async function pathExistsAsync(filePath: string): Promise<boolean> {
  try {
    await fs.promises.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ensure a directory exists, create if it doesn't
 */
export function ensureDir(dirPath: string): void {
  if (!pathExists(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Ensure a directory exists (async)
 */
export async function ensureDirAsync(dirPath: string): Promise<void> {
  if (!(await pathExistsAsync(dirPath))) {
    await fs.promises.mkdir(dirPath, { recursive: true });
  }
}

/**
 * Ensure all required directories exist
 */
export function ensureAllDirs(): void {
  ensureDir(getConfigDir());
  ensureDir(getRolesDir());
}

/**
 * Ensure all required directories exist (async)
 */
export async function ensureAllDirsAsync(): Promise<void> {
  await ensureDirAsync(getConfigDir());
  await ensureDirAsync(getRolesDir());
}

/**
 * Ensure the config directory exists (async)
 */
export async function ensureConfigDirAsync(): Promise<void> {
  await ensureDirAsync(getConfigDir());
}

/**
 * Get all role IDs from the roles directory
 */
export function listRoleIds(): string[] {
  const rolesDir = getRolesDir();
  if (!pathExists(rolesDir)) {
    return [];
  }
  
  const files = fs.readdirSync(rolesDir);
  return files
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => file.replace('.yaml', ''));
}

/**
 * Get all role IDs from the roles directory (async)
 */
export async function listRoleIdsAsync(): Promise<string[]> {
  const rolesDir = getRolesDir();
  if (!(await pathExistsAsync(rolesDir))) {
    return [];
  }
  
  const files = await fs.promises.readdir(rolesDir);
  return files
    .filter((file) => file.endsWith('.yaml'))
    .map((file) => file.replace('.yaml', ''));
}
