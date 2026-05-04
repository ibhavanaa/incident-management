'use strict';
const { v4: uuidv4 } = require('uuid');
const { signalQueue } = require('../config/redisConfig');
const metricsLogger = require('../utils/metricsLogger');

/**
 * SignalService
 *
 * Responsibilities:
 *  1. Validate incoming signal payload
 *  2. Assign signal_id and timestamp
 *  3. Push to BullMQ queue (non-blocking)
 *  4. Record metrics
 */

const VALID_ERROR_TYPES = [
  'CRASH', 'TIMEOUT', 'MEMORY_LEAK', 'CONNECTION_ERROR',
  'AUTH_FAILURE', 'DEGRADED', 'UNKNOWN',
];

const VALID_SEVERITIES = ['P0', 'P1', 'P2'];

const signalService = {
  /**
   * Validate and enqueue an incoming signal.
   * Returns immediately with signal_id (async processing).
   */
  async ingest(rawSignal) {
    // ── Validation ──────────────────────────────────────────────────────────
    const errors = [];

    if (!rawSignal.component_id || typeof rawSignal.component_id !== 'string') {
      errors.push('component_id is required and must be a string');
    }
    if (!rawSignal.error_type) {
      errors.push('error_type is required');
    } else if (!VALID_ERROR_TYPES.includes(rawSignal.error_type)) {
      errors.push(`error_type must be one of: ${VALID_ERROR_TYPES.join(', ')}`);
    }
    if (!rawSignal.message || typeof rawSignal.message !== 'string') {
      errors.push('message is required and must be a string');
    }
    if (rawSignal.severity && !VALID_SEVERITIES.includes(rawSignal.severity)) {
      errors.push(`severity must be one of: ${VALID_SEVERITIES.join(', ')}`);
    }

    if (errors.length > 0) {
      const err = new Error('Signal validation failed');
      err.status = 400;
      err.details = errors;
      throw err;
    }

    // ── Build Signal Payload ──────────────────────────────────────────────
    const signal = {
      signal_id: uuidv4(),
      component_id: rawSignal.component_id.trim(),
      error_type: rawSignal.error_type,
      message: rawSignal.message.slice(0, 1000),
      severity: rawSignal.severity || 'P2',
      timestamp: rawSignal.timestamp || new Date().toISOString(),
      payload: rawSignal.payload || {},
    };

    // ── Enqueue (non-blocking) ────────────────────────────────────────────
    const job = await signalQueue.add('process-signal', signal, {
      jobId: signal.signal_id, // Deduplicate by signal_id
    });

    metricsLogger.recordSignal();

    return {
      signal_id: signal.signal_id,
      job_id: job.id,
      status: 'queued',
      message: 'Signal accepted and queued for processing.',
    };
  },
};

module.exports = signalService;
