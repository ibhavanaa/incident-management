'use strict';
const incidentService = require('../services/incidentService');
const mongoRepository = require('../repositories/mongoRepository');

const incidentController = {
  /**
   * GET /incidents
   * Query params: status, severity, limit, offset
   */
  async getAll(req, res) {
    try {
      const { status, severity, limit, offset } = req.query;
      const result = await incidentService.getAllIncidents({
        status,
        severity,
        limit: limit ? parseInt(limit, 10) : 50,
        offset: offset ? parseInt(offset, 10) : 0,
      });
      return res.json({ success: true, data: result });
    } catch (err) {
      console.error('[IncidentController] getAll error:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch incidents' });
    }
  },

  /**
   * GET /incident/:id
   * Returns incident + RCA + linked signals from MongoDB
   */
  async getById(req, res) {
    try {
      const { id } = req.params;
      const incident = await incidentService.getIncidentById(id);

      // Enrich with raw signals from MongoDB
      const signals = await mongoRepository.findSignalsByWorkItemId(id);

      return res.json({
        success: true,
        data: {
          ...incident,
          signals,
          nextStates: incident.status !== 'CLOSED'
            ? require('../patterns/state/IncidentStateMachine').IncidentStateMachine.nextStates(incident.status)
            : [],
        },
      });
    } catch (err) {
      if (err.status === 404) {
        return res.status(404).json({ success: false, error: err.message });
      }
      console.error('[IncidentController] getById error:', err);
      return res.status(500).json({ success: false, error: 'Failed to fetch incident' });
    }
  },

  /**
   * PUT /incident/:id/status
   * Body: { status: 'INVESTIGATING' | 'RESOLVED' | 'CLOSED' }
   */
  async updateStatus(req, res) {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ success: false, error: 'status is required in request body' });
      }

      const updated = await incidentService.updateStatus(id, status);
      return res.json({
        success: true,
        message: `Incident transitioned to ${status}`,
        data: updated.toJSON ? updated.toJSON() : updated,
      });
    } catch (err) {
      if (err.status === 404) {
        return res.status(404).json({ success: false, error: err.message });
      }
      if (err.status === 422) {
        return res.status(422).json({ success: false, error: err.message });
      }
      console.error('[IncidentController] updateStatus error:', err);
      return res.status(500).json({ success: false, error: 'Failed to update incident status' });
    }
  },
};

module.exports = incidentController;
