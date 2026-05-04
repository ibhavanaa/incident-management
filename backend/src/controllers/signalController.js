'use strict';
const signalService = require('../services/signalService');

const signalController = {
  /**
   * POST /signal
   * Accepts a raw signal, validates it, and enqueues for async processing.
   * Returns 202 immediately — never blocks on DB operations.
   */
  async ingest(req, res) {
    try {
      const result = await signalService.ingest(req.body);
      return res.status(202).json({
        success: true,
        data: result,
      });
    } catch (err) {
      if (err.status === 400) {
        return res.status(400).json({
          success: false,
          error: err.message,
          details: err.details || [],
        });
      }
      console.error('[SignalController] Unexpected error:', err);
      return res.status(500).json({ success: false, error: 'Internal server error' });
    }
  },
};

module.exports = signalController;
