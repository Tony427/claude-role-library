/**
 * GitHub URL utilities for fetching raw content
 */

/**
 * Convert a GitHub URL to raw content URL
 * 
 * Examples:
 * - https://github.com/user/repo/blob/main/path/file.md 
 *   -> https://raw.githubusercontent.com/user/repo/main/path/file.md
 * - https://github.com/user/repo 
 *   -> null (can't convert repo URL to raw)
 */
export function toRawGitHubUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    
    if (parsed.hostname !== 'github.com') {
      return null;
    }

    // Check if it's already a raw URL
    if (parsed.hostname === 'raw.githubusercontent.com') {
      return url;
    }

    // Parse the path: /user/repo/blob/branch/path/to/file
    const pathParts = parsed.pathname.split('/').filter(Boolean);
    
    if (pathParts.length < 4) {
      // Not a file URL (e.g., just /user/repo)
      return null;
    }

    const [user, repo, type, branch, ...filePath] = pathParts;

    if (type !== 'blob') {
      return null;
    }

    // Construct raw URL
    return `https://raw.githubusercontent.com/${user}/${repo}/${branch}/${filePath.join('/')}`;
  } catch {
    return null;
  }
}

/**
 * Parse GitHub repository info from URL
 */
export function parseGitHubUrl(url: string): {
  owner: string;
  repo: string;
  branch?: string;
  path?: string;
} | null {
  try {
    const parsed = new URL(url);
    
    if (parsed.hostname !== 'github.com' && parsed.hostname !== 'raw.githubusercontent.com') {
      return null;
    }

    const pathParts = parsed.pathname.split('/').filter(Boolean);
    
    if (pathParts.length < 2) {
      return null;
    }

    const [owner, repo, type, branch, ...filePath] = pathParts;

    return {
      owner,
      repo: repo.replace(/\.git$/, ''),
      branch: type === 'blob' || type === 'tree' ? branch : undefined,
      path: filePath.length > 0 ? filePath.join('/') : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * Build a GitHub API URL for repository contents
 */
export function buildGitHubApiUrl(
  owner: string,
  repo: string,
  path?: string,
  branch?: string
): string {
  let url = `https://api.github.com/repos/${owner}/${repo}/contents`;
  
  if (path) {
    url += `/${path}`;
  }
  
  if (branch) {
    url += `?ref=${branch}`;
  }
  
  return url;
}

/**
 * Fetch content from a raw GitHub URL
 */
export async function fetchGitHubRawContent(rawUrl: string): Promise<string> {
  const response = await fetch(rawUrl);
  
  if (!response.ok) {
    throw new Error(`Failed to fetch ${rawUrl}: ${response.status} ${response.statusText}`);
  }
  
  return response.text();
}

/**
 * Fetch file content from GitHub using the API
 * This respects rate limits and handles authentication if provided
 */
export async function fetchGitHubContent(
  owner: string,
  repo: string,
  path: string,
  options?: {
    branch?: string;
    token?: string;
  }
): Promise<{
  content: string;
  sha: string;
  size: number;
}> {
  const apiUrl = buildGitHubApiUrl(owner, repo, path, options?.branch);
  
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'claude-role-library',
  };
  
  if (options?.token) {
    headers['Authorization'] = `token ${options.token}`;
  }
  
  const response = await fetch(apiUrl, { headers });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  const data = await response.json() as {
    content: string;
    encoding: string;
    sha: string;
    size: number;
  };
  
  if (data.encoding !== 'base64') {
    throw new Error(`Unexpected encoding: ${data.encoding}`);
  }
  
  // Decode base64 content
  const content = Buffer.from(data.content, 'base64').toString('utf-8');
  
  return {
    content,
    sha: data.sha,
    size: data.size,
  };
}

/**
 * List files in a GitHub directory
 */
export async function listGitHubDirectory(
  owner: string,
  repo: string,
  path?: string,
  options?: {
    branch?: string;
    token?: string;
  }
): Promise<Array<{
  name: string;
  path: string;
  sha: string;
  size: number;
  type: 'file' | 'dir';
  download_url: string | null;
}>> {
  const apiUrl = buildGitHubApiUrl(owner, repo, path, options?.branch);
  
  const headers: Record<string, string> = {
    'Accept': 'application/vnd.github.v3+json',
    'User-Agent': 'claude-role-library',
  };
  
  if (options?.token) {
    headers['Authorization'] = `token ${options.token}`;
  }
  
  const response = await fetch(apiUrl, { headers });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
  }
  
  const data = await response.json();
  
  if (!Array.isArray(data)) {
    throw new Error('Expected directory listing but got a file');
  }
  
  return data.map((item: any) => ({
    name: item.name,
    path: item.path,
    sha: item.sha,
    size: item.size,
    type: item.type as 'file' | 'dir',
    download_url: item.download_url,
  }));
}
