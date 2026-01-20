/**
 * Server State Management
 *
 * Centralized state for the MCP server session.
 */

import type { Role } from '../schemas/role.js';

/**
 * Session state container
 */
class ServerState {
  private _activeRole: Role | null = null;

  /**
   * Get the currently active role
   */
  get activeRole(): Role | null {
    return this._activeRole;
  }

  /**
   * Set the active role
   */
  setActiveRole(role: Role | null): void {
    this._activeRole = role;
  }

  /**
   * Clear the active role
   */
  clearActiveRole(): void {
    this._activeRole = null;
  }

  /**
   * Check if a role is active
   */
  hasActiveRole(): boolean {
    return this._activeRole !== null;
  }
}

/**
 * Singleton instance of server state
 */
export const serverState = new ServerState();
