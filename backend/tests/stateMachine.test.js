'use strict';
const { IncidentStateMachine, STATES } = require('../src/patterns/state/IncidentStateMachine');

describe('IncidentStateMachine.validate()', () => {
  // ── Valid transitions ────────────────────────────────────────────────────

  test('allows OPEN → INVESTIGATING', () => {
    const { valid } = IncidentStateMachine.validate('OPEN', 'INVESTIGATING');
    expect(valid).toBe(true);
  });

  test('allows INVESTIGATING → RESOLVED', () => {
    const { valid } = IncidentStateMachine.validate('INVESTIGATING', 'RESOLVED');
    expect(valid).toBe(true);
  });

  test('allows RESOLVED → CLOSED when RCA exists', () => {
    const { valid } = IncidentStateMachine.validate('RESOLVED', 'CLOSED', true);
    expect(valid).toBe(true);
  });

  // ── RCA enforcement ──────────────────────────────────────────────────────

  test('blocks RESOLVED → CLOSED without RCA', () => {
    const { valid, error } = IncidentStateMachine.validate('RESOLVED', 'CLOSED', false);
    expect(valid).toBe(false);
    expect(error).toMatch(/RCA/i);
  });

  test('blocks RESOLVED → CLOSED when hasRCA is undefined (defaults to false)', () => {
    const { valid } = IncidentStateMachine.validate('RESOLVED', 'CLOSED');
    expect(valid).toBe(false);
  });

  // ── Skipped transitions (not allowed) ────────────────────────────────────

  test('blocks OPEN → RESOLVED (skip)', () => {
    const { valid, error } = IncidentStateMachine.validate('OPEN', 'RESOLVED');
    expect(valid).toBe(false);
    expect(error).toMatch(/Invalid transition/i);
  });

  test('blocks OPEN → CLOSED (skip)', () => {
    const { valid } = IncidentStateMachine.validate('OPEN', 'CLOSED');
    expect(valid).toBe(false);
  });

  test('blocks INVESTIGATING → CLOSED (skip)', () => {
    const { valid } = IncidentStateMachine.validate('INVESTIGATING', 'CLOSED');
    expect(valid).toBe(false);
  });

  // ── Backward transitions ─────────────────────────────────────────────────

  test('blocks backward transition INVESTIGATING → OPEN', () => {
    const { valid } = IncidentStateMachine.validate('INVESTIGATING', 'OPEN');
    expect(valid).toBe(false);
  });

  test('blocks backward transition RESOLVED → INVESTIGATING', () => {
    const { valid } = IncidentStateMachine.validate('RESOLVED', 'INVESTIGATING');
    expect(valid).toBe(false);
  });

  // ── Same state ───────────────────────────────────────────────────────────

  test('blocks transitioning to the same state', () => {
    const { valid, error } = IncidentStateMachine.validate('OPEN', 'OPEN');
    expect(valid).toBe(false);
    expect(error).toMatch(/already in state/i);
  });

  // ── Terminal state ───────────────────────────────────────────────────────

  test('blocks any transition FROM CLOSED (terminal state)', () => {
    const { valid } = IncidentStateMachine.validate('CLOSED', 'OPEN');
    expect(valid).toBe(false);
  });

  // ── Invalid state names ──────────────────────────────────────────────────

  test('rejects unknown current state', () => {
    const { valid, error } = IncidentStateMachine.validate('PENDING', 'OPEN');
    expect(valid).toBe(false);
    expect(error).toMatch(/Unknown current state/i);
  });

  test('rejects unknown target state', () => {
    const { valid, error } = IncidentStateMachine.validate('OPEN', 'ARCHIVED');
    expect(valid).toBe(false);
    expect(error).toMatch(/Unknown target state/i);
  });

  // ── Helper methods ───────────────────────────────────────────────────────

  test('nextStates returns correct options for OPEN', () => {
    expect(IncidentStateMachine.nextStates('OPEN')).toEqual(['INVESTIGATING']);
  });

  test('nextStates returns empty array for CLOSED', () => {
    expect(IncidentStateMachine.nextStates('CLOSED')).toEqual([]);
  });

  test('describe returns a non-empty string for valid states', () => {
    Object.values(STATES).forEach((state) => {
      const desc = IncidentStateMachine.describe(state);
      expect(typeof desc).toBe('string');
      expect(desc.length).toBeGreaterThan(0);
    });
  });
});
