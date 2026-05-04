'use strict';

/**
 * Incident State Machine
 *
 * Enforces sequential state transitions:
 *   OPEN → INVESTIGATING → RESOLVED → CLOSED
 *
 * Rules:
 *  - Transitions must follow the allowed path (no skipping)
 *  - CLOSED requires an RCA to exist
 */

const STATES = Object.freeze({
  OPEN: 'OPEN',
  INVESTIGATING: 'INVESTIGATING',
  RESOLVED: 'RESOLVED',
  CLOSED: 'CLOSED',
});

// Allowed transitions: currentState → [allowedNextStates]
const TRANSITIONS = Object.freeze({
  OPEN: ['INVESTIGATING'],
  INVESTIGATING: ['RESOLVED'],
  RESOLVED: ['CLOSED'],
  CLOSED: [], // Terminal state
});

const STATE_DESCRIPTIONS = {
  OPEN: 'Incident detected, awaiting investigation.',
  INVESTIGATING: 'Team is actively investigating the incident.',
  RESOLVED: 'Root cause identified and fix applied. Awaiting closure.',
  CLOSED: 'Incident fully closed with RCA documented.',
};

class IncidentStateMachine {
  /**
   * Validate a state transition.
   * @param {string} currentStatus - Current incident status
   * @param {string} targetStatus - Desired next status
   * @param {boolean} hasRCA - Whether an RCA record exists for this incident
   * @returns {{ valid: boolean, error?: string }}
   */
  static validate(currentStatus, targetStatus, hasRCA = false) {
    if (!STATES[currentStatus]) {
      return { valid: false, error: `Unknown current state: ${currentStatus}` };
    }
    if (!STATES[targetStatus]) {
      return { valid: false, error: `Unknown target state: ${targetStatus}` };
    }
    if (currentStatus === targetStatus) {
      return { valid: false, error: `Incident is already in state: ${currentStatus}` };
    }

    const allowed = TRANSITIONS[currentStatus];
    if (!allowed.includes(targetStatus)) {
      return {
        valid: false,
        error: `Invalid transition: ${currentStatus} → ${targetStatus}. Allowed: [${allowed.join(', ') || 'none'}]`,
      };
    }

    // CLOSED requires RCA
    if (targetStatus === STATES.CLOSED && !hasRCA) {
      return {
        valid: false,
        error: 'Cannot close incident: Root Cause Analysis (RCA) is mandatory before closing.',
      };
    }

    return { valid: true };
  }

  /**
   * Get a human-readable description of a state.
   */
  static describe(state) {
    return STATE_DESCRIPTIONS[state] || 'Unknown state';
  }

  /**
   * Get all allowed next states from current state.
   */
  static nextStates(currentStatus) {
    return TRANSITIONS[currentStatus] || [];
  }

  static get STATES() {
    return STATES;
  }
}

module.exports = { IncidentStateMachine, STATES, TRANSITIONS };
