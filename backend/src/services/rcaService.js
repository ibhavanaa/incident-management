'use strict';
const sqlRepository = require('../repositories/sqlRepository');
const cacheRepository = require('../repositories/cacheRepository');

/**
 * RCAService
 *
 * Handles creation and validation of Root Cause Analysis records.
 * Enforces that all required fields are present before an incident
 * can be transitioned to CLOSED.
 */
const rcaService = {
  /**
   * Validate RCA payload — all 3 required fields must be non-empty strings.
   * @returns {{ valid: boolean, errors: string[] }}
   */
  validate(data) {
    const errors = [];

    if (!data.root_cause || !data.root_cause.trim()) {
      errors.push('root_cause is required and cannot be empty');
    }
    if (!data.fix_applied || !data.fix_applied.trim()) {
      errors.push('fix_applied is required and cannot be empty');
    }
    if (!data.prevention_steps || !data.prevention_steps.trim()) {
      errors.push('prevention_steps is required and cannot be empty');
    }
    if (data.root_cause && data.root_cause.trim().length < 10) {
      errors.push('root_cause must be at least 10 characters');
    }
    if (data.fix_applied && data.fix_applied.trim().length < 10) {
      errors.push('fix_applied must be at least 10 characters');
    }
    if (data.prevention_steps && data.prevention_steps.trim().length < 10) {
      errors.push('prevention_steps must be at least 10 characters');
    }

    return { valid: errors.length === 0, errors };
  },

  /**
   * Submit or update an RCA for a WorkItem.
   * Validates fields before persisting.
   */
  async submitRCA(workItemId, data) {
    // Confirm work item exists
    const workItem = await sqlRepository.findWorkItemById(workItemId);
    if (!workItem) {
      const err = new Error(`Incident ${workItemId} not found`);
      err.status = 404;
      throw err;
    }

    // Cannot add RCA to CLOSED incidents
    if (workItem.status === 'CLOSED') {
      const err = new Error('Cannot modify RCA on a CLOSED incident');
      err.status = 409;
      throw err;
    }

    // Validate
    const { valid, errors } = rcaService.validate(data);
    if (!valid) {
      const err = new Error('RCA validation failed');
      err.status = 400;
      err.details = errors;
      throw err;
    }

    const rcaPayload = {
      work_item_id: workItemId,
      root_cause: data.root_cause.trim(),
      fix_applied: data.fix_applied.trim(),
      prevention_steps: data.prevention_steps.trim(),
      incident_start: data.incident_start ? new Date(data.incident_start) : workItem.start_time,
      incident_end: data.incident_end ? new Date(data.incident_end) : workItem.end_time,
      authored_by: data.authored_by || 'system',
    };

    // Upsert: update if exists, create if not
    const existing = await sqlRepository.findRCAByWorkItemId(workItemId);
    let rca;
    if (existing) {
      await sqlRepository.updateRCA(workItemId, rcaPayload);
      rca = await sqlRepository.findRCAByWorkItemId(workItemId);
    } else {
      rca = await sqlRepository.createRCA(rcaPayload);
    }

    // Invalidate caches
    await cacheRepository.invalidateIncident(workItemId);
    await cacheRepository.invalidateDashboard();

    console.log(`[RCAService] RCA ${existing ? 'updated' : 'created'} for WorkItem ${workItemId}`);
    return rca;
  },

  /**
   * Check if a complete RCA exists for a WorkItem.
   */
  async hasCompleteRCA(workItemId) {
    const rca = await sqlRepository.findRCAByWorkItemId(workItemId);
    if (!rca) return false;
    const { valid } = rcaService.validate(rca);
    return valid;
  },
};

module.exports = rcaService;
