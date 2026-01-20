/**
 * MCP Resource Handlers
 *
 * Contains resource definitions and handlers for the Claude Role Library MCP server.
 */

import { roleManager } from '../core/role-manager.js';
import { serverState } from './state.js';
import type { Resource } from '@modelcontextprotocol/sdk/types.js';

/**
 * Resource definitions
 */
export const resources: Resource[] = [
  {
    uri: 'claude-role-library://active-role',
    name: 'Active Role',
    description: 'The currently active role\'s prompt content',
    mimeType: 'text/plain',
  },
];

/**
 * Resource content type
 */
export interface ResourceContent {
  uri: string;
  mimeType: string;
  text: string;
}

/**
 * Resource read result type
 */
export interface ResourceReadResult {
  contents: ResourceContent[];
}

/**
 * Read resource content
 */
export async function readResource(uri: string): Promise<ResourceReadResult> {
  if (uri === 'claude-role-library://active-role') {
    const activeRole = serverState.activeRole;

    if (!activeRole) {
      return {
        contents: [
          {
            uri,
            mimeType: 'text/plain',
            text: 'No role is currently active.',
          },
        ],
      };
    }

    const prompt = roleManager.composePrompt(activeRole);

    return {
      contents: [
        {
          uri,
          mimeType: 'text/plain',
          text: prompt,
        },
      ],
    };
  }

  throw new Error(`Unknown resource: ${uri}`);
}
