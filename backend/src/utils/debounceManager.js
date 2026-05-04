'use strict';
const { redisClient } = require('../config/redisConfig');

const DEBOUNCE_TTL_SECONDS = 10;
const DEBOUNCE_KEY_PREFIX = 'debounce:';

/**
 * DebounceManager
 *
 * Uses Redis to enforce a 10-second debounce window per component_id.
 * If a WorkItem already exists for a component within the window,
 * all subsequent signals are linked to that same WorkItem.
 *
 * Key format: debounce:{component_id} → work_item_id
 * TTL: 10 seconds (sliding via SET ... EX)
 */
class DebounceManager {
  /**
   * Check if an active WorkItem exists for this component within the debounce window.
   * @param {string} componentId
   * @returns {Promise<string|null>} work_item_id if exists, null otherwise
   */
  async getActiveWorkItemId(componentId) {
    const key = `${DEBOUNCE_KEY_PREFIX}${componentId}`;
    const value = await redisClient.get(key);
    return value || null;
  }

  /**
   * Register a WorkItem as the active debounce target for this component.
   * Refreshes the TTL each time it's called.
   * @param {string} componentId
   * @param {string} workItemId
   */
  async setActiveWorkItem(componentId, workItemId) {
    const key = `${DEBOUNCE_KEY_PREFIX}${componentId}`;
    await redisClient.set(key, workItemId, 'EX', DEBOUNCE_TTL_SECONDS);
  }

  /**
   * Extend the debounce window for an existing WorkItem.
   * Called when a new signal arrives for the same component.
   * @param {string} componentId
   */
  async extendWindow(componentId) {
    const key = `${DEBOUNCE_KEY_PREFIX}${componentId}`;
    await redisClient.expire(key, DEBOUNCE_TTL_SECONDS);
  }

  /**
   * Clear the debounce key (e.g., when manually resetting).
   * @param {string} componentId
   */
  async clearDebounce(componentId) {
    const key = `${DEBOUNCE_KEY_PREFIX}${componentId}`;
    await redisClient.del(key);
  }
}

module.exports = new DebounceManager();
