'use strict';
const WorkItem = require('../models/WorkItem');
const RCA = require('../models/RCA');
const { withRetry } = require('../utils/retryHandler');
const { Op } = require('sequelize');

/**
 * SQL Repository — WorkItem and RCA CRUD operations via Sequelize
 */
const sqlRepository = {
  // ─── WorkItem ──────────────────────────────────────────────────────────────

  async createWorkItem(data) {
    return withRetry(() => WorkItem.create(data), {
      label: 'createWorkItem',
      maxAttempts: 3,
    });
  },

  async findWorkItemById(id) {
    return withRetry(
      () =>
        WorkItem.findByPk(id, {
          include: [{ model: RCA, as: 'rca' }],
        }),
      { label: 'findWorkItemById', maxAttempts: 3 }
    );
  },

  async findAllWorkItems({ status, severity, limit = 100, offset = 0 } = {}) {
    const where = {};
    if (status) where.status = status;
    if (severity) where.severity = severity;

    return withRetry(
      () =>
        WorkItem.findAndCountAll({
          where,
          include: [{ model: RCA, as: 'rca' }],
          order: [
            // Sort: P0 first, then by start_time desc
            ['severity', 'ASC'],
            ['start_time', 'DESC'],
          ],
          limit,
          offset,
        }),
      { label: 'findAllWorkItems', maxAttempts: 3 }
    );
  },

  async updateWorkItemStatus(id, status, extraFields = {}) {
    return withRetry(
      () =>
        WorkItem.update({ status, ...extraFields }, { where: { id }, returning: true }),
      { label: 'updateWorkItemStatus', maxAttempts: 3 }
    );
  },

  async incrementSignalCount(id) {
    return withRetry(
      () => WorkItem.increment('signal_count', { where: { id } }),
      { label: 'incrementSignalCount', maxAttempts: 3 }
    );
  },

  // ─── RCA ──────────────────────────────────────────────────────────────────

  async createRCA(data) {
    return withRetry(() => RCA.create(data), {
      label: 'createRCA',
      maxAttempts: 3,
    });
  },

  async findRCAByWorkItemId(workItemId) {
    return withRetry(
      () => RCA.findOne({ where: { work_item_id: workItemId } }),
      { label: 'findRCAByWorkItemId', maxAttempts: 3 }
    );
  },

  async updateRCA(workItemId, data) {
    return withRetry(
      () => RCA.update(data, { where: { work_item_id: workItemId }, returning: true }),
      { label: 'updateRCA', maxAttempts: 3 }
    );
  },
};

module.exports = sqlRepository;
