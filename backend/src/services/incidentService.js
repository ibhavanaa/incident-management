'use strict';
const sqlRepository = require('../repositories/sqlRepository');
const cacheRepository = require('../repositories/cacheRepository');
const { IncidentStateMachine } = require('../patterns/state/IncidentStateMachine');
const AlertContext = require('../patterns/strategy/AlertContext');
const metricsLogger = require('../utils/metricsLogger');
const rcaService = require('./rcaService');

/**
 * IncidentService
 *
 * Manages the full WorkItem lifecycle:
 *  - Create WorkItems
 *  - Fetch/list incidents
 *  - State transitions (State Pattern)
 *  - Alert dispatch (Strategy Pattern)
 *  - MTTR calculation
 */
const incidentService = {
  /**
   * Create a new WorkItem for a component_id.
   * Called by the signal worker when no debounce match is found.
   */
  async createWorkItem({ component_id, title, severity }) {
    const workItem = await sqlRepository.createWorkItem({
      component_id,
      title: title || `Incident: ${component_id}`,
      severity: severity || 'P2',
      status: 'OPEN',
      start_time: new Date(),
    });

    // Fire alert strategy based on severity
    const alertContext = new AlertContext(workItem.severity);
    const alertResult = alertContext.executeAlert(workItem);

    // Mark alert as sent
    await sqlRepository.updateWorkItemStatus(workItem.id, 'OPEN', { alert_sent: true });

    // Invalidate dashboard cache
    await cacheRepository.invalidateDashboard();

    metricsLogger.recordWorkItemCreated();
    console.log(
      `[IncidentService] WorkItem created: ${workItem.id} (${workItem.severity}) for component=${component_id}`
    );

    return workItem;
  },

  /**
   * Get all incidents (with Redis cache).
   */
  async getAllIncidents(filters = {}) {
    // Try cache first (only for unfiltered requests)
    if (!filters.status && !filters.severity) {
      const cached = await cacheRepository.getDashboard();
      if (cached) return cached;
    }

    const result = await sqlRepository.findAllWorkItems(filters);
    const response = {
      total: result.count,
      incidents: result.rows.map((wi) => wi.toJSON()),
    };

    // Cache unfiltered results
    if (!filters.status && !filters.severity) {
      await cacheRepository.setDashboard(response);
    }

    return response;
  },

  /**
   * Get a single incident by ID (with Redis cache).
   */
  async getIncidentById(id) {
    const cached = await cacheRepository.getIncident(id);
    if (cached) return cached;

    const workItem = await sqlRepository.findWorkItemById(id);
    if (!workItem) {
      const err = new Error(`Incident ${id} not found`);
      err.status = 404;
      throw err;
    }

    const data = workItem.toJSON();
    await cacheRepository.setIncident(id, data);
    return data;
  },

  /**
   * Transition incident to a new status.
   * Enforces State Machine rules and RCA validation.
   */
  async updateStatus(id, targetStatus) {
    const workItem = await sqlRepository.findWorkItemById(id);
    if (!workItem) {
      const err = new Error(`Incident ${id} not found`);
      err.status = 404;
      throw err;
    }

    // Check if RCA exists (required for CLOSED)
    const hasRCA = !!(workItem.rca);

    // Validate transition
    const { valid, error } = IncidentStateMachine.validate(
      workItem.status,
      targetStatus,
      hasRCA
    );

    if (!valid) {
      const err = new Error(error);
      err.status = 422;
      throw err;
    }

    // Build extra fields for RESOLVED → compute end_time and MTTR
    const extraFields = {};
    if (targetStatus === 'RESOLVED') {
      extraFields.end_time = new Date();
      extraFields.mttr_seconds = Math.floor(
        (extraFields.end_time - new Date(workItem.start_time)) / 1000
      );
    }

    await sqlRepository.updateWorkItemStatus(id, targetStatus, extraFields);

    // Invalidate caches
    await cacheRepository.invalidateIncident(id);
    await cacheRepository.invalidateDashboard();

    console.log(
      `[IncidentService] WorkItem ${id} transitioned: ${workItem.status} → ${targetStatus}`
    );

    return sqlRepository.findWorkItemById(id);
  },

  /**
   * Increment signal count on an existing WorkItem (debounce grouping).
   */
  async incrementSignalCount(id) {
    await sqlRepository.incrementSignalCount(id);
    await cacheRepository.invalidateIncident(id);
    await cacheRepository.invalidateDashboard();
  },
};

module.exports = incidentService;
