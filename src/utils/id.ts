import * as crypto from 'crypto';

/**
 * Convert a string to kebab-case
 */
export function toKebabCase(str: string): string {
  return str
    .trim()
    .toLowerCase()
    // Replace non-alphanumeric characters with hyphens
    .replace(/[^a-z0-9]+/g, '-')
    // Remove leading/trailing hyphens
    .replace(/^-+|-+$/g, '')
    // Replace multiple consecutive hyphens with single hyphen
    .replace(/-+/g, '-');
}

/**
 * Generate a unique role ID from a name
 * If the name results in an empty ID, generates a random ID
 */
export function generateRoleId(name: string): string {
  const kebabName = toKebabCase(name);
  
  if (kebabName.length === 0) {
    // Generate random ID if name doesn't produce valid kebab-case
    return `role-${generateShortId()}`;
  }
  
  return kebabName;
}

/**
 * Generate a short random ID (8 characters)
 */
export function generateShortId(): string {
  return crypto.randomBytes(4).toString('hex');
}

/**
 * Generate a unique ID by appending a suffix if needed
 */
export function generateUniqueId(baseId: string, existingIds: string[]): string {
  if (!existingIds.includes(baseId)) {
    return baseId;
  }
  
  let counter = 1;
  let newId = `${baseId}-${counter}`;
  
  while (existingIds.includes(newId)) {
    counter++;
    newId = `${baseId}-${counter}`;
  }
  
  return newId;
}

/**
 * Validate that an ID is in valid kebab-case format
 */
export function isValidId(id: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);
}

/**
 * Calculate SHA256 hash of a string
 */
export function calculateHash(content: string): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

/**
 * Calculate hash with prefix (e.g., "sha256:abc123...")
 */
export function calculateHashWithPrefix(content: string): string {
  return `sha256:${calculateHash(content)}`;
}
