#!/usr/bin/env bun

/**
 * Claude Role Library
 * 
 * A role selector for Claude - easily switch between expert roles
 * in Claude Code CLI and Desktop.
 */

import { startServer } from './server/index.js';

// Export schemas for library usage
export * from './schemas/index.js';

// Export utilities
export * from './utils/index.js';

// Export core managers
export * from './core/index.js';

// Start MCP server when run directly
startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
