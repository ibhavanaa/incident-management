'use strict';
const Signal = require('../models/Signal');
const { withRetry } = require('../utils/retryHandler');

/**
 * MongoDB Repository — Signal document operations via Mongoose
 */
const mongoRepository = {
  async insertSignal(data) {
    return withRetry(() => Signal.create(data), {
      label: 'insertSignal',
      maxAttempts: 3,
    });
  },

  async findSignalsByWorkItemId(workItemId) {
    return withRetry(
      () =>
        Signal.find({ work_item_id: workItemId })
          .sort({ createdAt: -1 })
          .limit(100)
          .lean(),
      { label: 'findSignalsByWorkItemId', maxAttempts: 3 }
    );
  },

  async findSignalsByComponentId(componentId, limitMinutes = 60) {
    const since = new Date(Date.now() - limitMinutes * 60 * 1000);
    return withRetry(
      () =>
        Signal.find({ component_id: componentId, createdAt: { $gte: since } })
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
      { label: 'findSignalsByComponentId', maxAttempts: 3 }
    );
  },

  async markSignalProcessed(signalId, workItemId) {
    return withRetry(
      () =>
        Signal.updateOne(
          { signal_id: signalId },
          { $set: { processed: true, work_item_id: workItemId } }
        ),
      { label: 'markSignalProcessed', maxAttempts: 3 }
    );
  },

  async markSignalFailed(signalId, error) {
    return withRetry(
      () =>
        Signal.updateOne(
          { signal_id: signalId },
          { $set: { processing_error: error } }
        ),
      { label: 'markSignalFailed', maxAttempts: 3 }
    );
  },

  async getRecentSignalCount(since = 5) {
    const cutoff = new Date(Date.now() - since * 60 * 1000);
    return Signal.countDocuments({ createdAt: { $gte: cutoff } });
  },
};

module.exports = mongoRepository;
