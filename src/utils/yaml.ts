import * as fs from 'fs';
import * as YAML from 'yaml';

/**
 * Read and parse a YAML file
 */
export function readYaml<T>(filePath: string): T {
  const content = fs.readFileSync(filePath, 'utf-8');
  return YAML.parse(content) as T;
}

/**
 * Read and parse a YAML file (async)
 */
export async function readYamlAsync<T>(filePath: string): Promise<T> {
  const content = await fs.promises.readFile(filePath, 'utf-8');
  return YAML.parse(content) as T;
}

/**
 * Write data to a YAML file
 */
export function writeYaml<T>(filePath: string, data: T): void {
  const content = YAML.stringify(data, {
    indent: 2,
    lineWidth: 0, // Disable line wrapping
  });
  fs.writeFileSync(filePath, content, 'utf-8');
}

/**
 * Write data to a YAML file (async)
 */
export async function writeYamlAsync<T>(filePath: string, data: T): Promise<void> {
  const content = YAML.stringify(data, {
    indent: 2,
    lineWidth: 0, // Disable line wrapping
  });
  await fs.promises.writeFile(filePath, content, 'utf-8');
}

/**
 * Parse YAML string to object
 */
export function parseYaml<T>(content: string): T {
  return YAML.parse(content) as T;
}

/**
 * Stringify object to YAML string
 */
export function stringifyYaml<T>(data: T): string {
  return YAML.stringify(data, {
    indent: 2,
    lineWidth: 0,
  });
}

/**
 * Check if a file exists and is readable YAML
 */
export function isValidYamlFile(filePath: string): boolean {
  try {
    readYaml(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Check if a file exists and is readable YAML (async)
 */
export async function isValidYamlFileAsync(filePath: string): Promise<boolean> {
  try {
    await readYamlAsync(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * Safe read YAML with default value
 */
export function readYamlOrDefault<T>(filePath: string, defaultValue: T): T {
  try {
    return readYaml<T>(filePath);
  } catch {
    return defaultValue;
  }
}

/**
 * Safe read YAML with default value (async)
 */
export async function readYamlOrDefaultAsync<T>(filePath: string, defaultValue: T): Promise<T> {
  try {
    return await readYamlAsync<T>(filePath);
  } catch {
    return defaultValue;
  }
}
