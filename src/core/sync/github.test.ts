import { describe, it, expect } from 'bun:test';
import {
  toRawGitHubUrl,
  parseGitHubUrl,
  buildGitHubApiUrl,
} from './github.js';

describe('GitHub Utilities', () => {
  describe('toRawGitHubUrl', () => {
    it('should convert blob URL to raw URL', () => {
      const url = 'https://github.com/langgptai/awesome-claude-prompts/blob/main/prompts/code-reviewer.md';
      const expected = 'https://raw.githubusercontent.com/langgptai/awesome-claude-prompts/main/prompts/code-reviewer.md';
      expect(toRawGitHubUrl(url)).toBe(expected);
    });

    it('should handle nested paths', () => {
      const url = 'https://github.com/user/repo/blob/develop/src/deep/path/file.ts';
      const expected = 'https://raw.githubusercontent.com/user/repo/develop/src/deep/path/file.ts';
      expect(toRawGitHubUrl(url)).toBe(expected);
    });

    it('should return null for repository root URL', () => {
      const url = 'https://github.com/user/repo';
      expect(toRawGitHubUrl(url)).toBeNull();
    });

    it('should return null for tree URL', () => {
      const url = 'https://github.com/user/repo/tree/main/src';
      expect(toRawGitHubUrl(url)).toBeNull();
    });

    it('should return null for non-GitHub URL', () => {
      const url = 'https://gitlab.com/user/repo/blob/main/file.md';
      expect(toRawGitHubUrl(url)).toBeNull();
    });

    it('should return null for invalid URL', () => {
      expect(toRawGitHubUrl('not-a-url')).toBeNull();
    });
  });

  describe('parseGitHubUrl', () => {
    it('should parse repository URL', () => {
      const url = 'https://github.com/langgptai/awesome-claude-prompts';
      const result = parseGitHubUrl(url);
      expect(result).toEqual({
        owner: 'langgptai',
        repo: 'awesome-claude-prompts',
        branch: undefined,
        path: undefined,
      });
    });

    it('should parse blob URL with branch and path', () => {
      const url = 'https://github.com/user/repo/blob/main/src/file.ts';
      const result = parseGitHubUrl(url);
      expect(result).toEqual({
        owner: 'user',
        repo: 'repo',
        branch: 'main',
        path: 'src/file.ts',
      });
    });

    it('should parse tree URL', () => {
      const url = 'https://github.com/user/repo/tree/develop/src';
      const result = parseGitHubUrl(url);
      expect(result).toEqual({
        owner: 'user',
        repo: 'repo',
        branch: 'develop',
        path: 'src',
      });
    });

    it('should handle .git suffix', () => {
      const url = 'https://github.com/user/repo.git';
      const result = parseGitHubUrl(url);
      expect(result?.repo).toBe('repo');
    });

    it('should return null for non-GitHub URL', () => {
      const url = 'https://gitlab.com/user/repo';
      expect(parseGitHubUrl(url)).toBeNull();
    });

    it('should return null for invalid path', () => {
      const url = 'https://github.com/onlyuser';
      expect(parseGitHubUrl(url)).toBeNull();
    });
  });

  describe('buildGitHubApiUrl', () => {
    it('should build basic contents URL', () => {
      const url = buildGitHubApiUrl('user', 'repo');
      expect(url).toBe('https://api.github.com/repos/user/repo/contents');
    });

    it('should include path', () => {
      const url = buildGitHubApiUrl('user', 'repo', 'src/file.ts');
      expect(url).toBe('https://api.github.com/repos/user/repo/contents/src/file.ts');
    });

    it('should include branch as query parameter', () => {
      const url = buildGitHubApiUrl('user', 'repo', 'file.ts', 'develop');
      expect(url).toBe('https://api.github.com/repos/user/repo/contents/file.ts?ref=develop');
    });

    it('should handle path and branch together', () => {
      const url = buildGitHubApiUrl('user', 'repo', 'src/deep/file.ts', 'main');
      expect(url).toBe('https://api.github.com/repos/user/repo/contents/src/deep/file.ts?ref=main');
    });
  });
});
