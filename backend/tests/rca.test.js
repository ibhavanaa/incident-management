'use strict';
const rcaService = require('../src/services/rcaService');

/**
 * Unit tests for RCA validation logic.
 * These tests do NOT require any DB connection — pure business logic.
 */
describe('RCAService.validate()', () => {
  // ── Valid cases ──────────────────────────────────────────────────────────

  test('accepts a valid, complete RCA', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: 'Database connection pool exhausted due to slow queries.',
      fix_applied: 'Increased pool size and added query timeout of 5s.',
      prevention_steps: 'Add alerting on connection pool usage exceeding 80%.',
    });
    expect(valid).toBe(true);
    expect(errors).toHaveLength(0);
  });

  // ── Missing fields ───────────────────────────────────────────────────────

  test('rejects when root_cause is missing', () => {
    const { valid, errors } = rcaService.validate({
      fix_applied: 'Rolled back deployment v2.4.1',
      prevention_steps: 'Add canary deployment pipeline with automatic rollback.',
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('root_cause'))).toBe(true);
  });

  test('rejects when fix_applied is missing', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: 'Memory leak in authentication service.',
      prevention_steps: 'Add memory profiling in CI pipeline.',
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('fix_applied'))).toBe(true);
  });

  test('rejects when prevention_steps is missing', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: 'DNS resolution failure in eu-west-1.',
      fix_applied: 'Updated DNS configuration and flushed resolver cache.',
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('prevention_steps'))).toBe(true);
  });

  // ── Empty strings ────────────────────────────────────────────────────────

  test('rejects empty string fields', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: '',
      fix_applied: '',
      prevention_steps: '',
    });
    expect(valid).toBe(false);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });

  test('rejects whitespace-only fields', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: '   ',
      fix_applied: '   ',
      prevention_steps: '   ',
    });
    expect(valid).toBe(false);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });

  // ── Min length validation ────────────────────────────────────────────────

  test('rejects fields shorter than 10 characters', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: 'Bug.',      // < 10 chars
      fix_applied: 'Fixed it', // < 10 chars
      prevention_steps: 'Monitor all services carefully and set up alerts.',
    });
    expect(valid).toBe(false);
    expect(errors.some((e) => e.includes('root_cause') && e.includes('10 characters'))).toBe(true);
  });

  // ── All fields missing ───────────────────────────────────────────────────

  test('rejects empty object', () => {
    const { valid, errors } = rcaService.validate({});
    expect(valid).toBe(false);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });

  test('rejects null input fields', () => {
    const { valid, errors } = rcaService.validate({
      root_cause: null,
      fix_applied: null,
      prevention_steps: null,
    });
    expect(valid).toBe(false);
    expect(errors.length).toBeGreaterThanOrEqual(3);
  });
});
