'use strict';
const rcaService = require('../services/rcaService');

const rcaController = {
  /**
   * POST /incident/:id/rca
   * Submit or update an RCA for an incident.
   * Body: { root_cause, fix_applied, prevention_steps, incident_start?, incident_end?, authored_by? }
   */
  async submit(req, res) {
    try {
      const { id } = req.params;
      const rca = await rcaService.submitRCA(id, req.body);
      return res.status(201).json({
        success: true,
        message: 'RCA submitted successfully. Incident can now be closed.',
        data: rca,
      });
    } catch (err) {
      if (err.status === 404) {
        return res.status(404).json({ success: false, error: err.message });
      }
      if (err.status === 400) {
        return res.status(400).json({
          success: false,
          error: err.message,
          details: err.details || [],
        });
      }
      if (err.status === 409) {
        return res.status(409).json({ success: false, error: err.message });
      }
      console.error('[RCAController] submit error:', err);
      return res.status(500).json({ success: false, error: 'Failed to submit RCA' });
    }
  },
};

module.exports = rcaController;
