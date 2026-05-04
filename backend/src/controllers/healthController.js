'use strict';
const { sequelize } = require('../config/dbConfig');
const { mongoose } = require('../config/mongoConfig');
const cacheRepository = require('../repositories/cacheRepository');
const { signalQueue } = require('../config/redisConfig');
const metricsLogger = require('../utils/metricsLogger');

const healthController = {
  /**
   * GET /health
   * Returns connectivity status for all dependencies + live metrics.
   */
  async check(req, res) {
    const health = {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime_seconds: Math.floor(process.uptime()),
      services: {},
      metrics: {},
    };

    // ── PostgreSQL ────────────────────────────────────────────────────────
    try {
      await sequelize.authenticate();
      health.services.postgres = { status: 'healthy' };
    } catch (err) {
      health.services.postgres = { status: 'unhealthy', error: err.message };
      health.status = 'degraded';
    }

    // ── MongoDB ───────────────────────────────────────────────────────────
    try {
      const mongoState = mongoose.connection.readyState;
      // 0=disconnected, 1=connected, 2=connecting, 3=disconnecting
      const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
      health.services.mongodb = {
        status: mongoState === 1 ? 'healthy' : 'unhealthy',
        state: stateMap[mongoState] || 'unknown',
      };
      if (mongoState !== 1) health.status = 'degraded';
    } catch (err) {
      health.services.mongodb = { status: 'unhealthy', error: err.message };
      health.status = 'degraded';
    }

    // ── Redis ─────────────────────────────────────────────────────────────
    try {
      const pong = await cacheRepository.ping();
      health.services.redis = { status: pong === 'PONG' ? 'healthy' : 'unhealthy' };
    } catch (err) {
      health.services.redis = { status: 'unhealthy', error: err.message };
      health.status = 'degraded';
    }

    // ── Queue ─────────────────────────────────────────────────────────────
    try {
      const jobCounts = await signalQueue.getJobCounts('waiting', 'active', 'failed', 'completed');
      health.services.queue = { status: 'healthy', jobs: jobCounts };
      metricsLogger.setQueueDepth(jobCounts.waiting + jobCounts.active);
    } catch (err) {
      health.services.queue = { status: 'unhealthy', error: err.message };
    }

    // ── Metrics ───────────────────────────────────────────────────────────
    health.metrics = metricsLogger.getStats();

    const statusCode = health.status === 'ok' ? 200 : 207;
    return res.status(statusCode).json(health);
  },
};

module.exports = healthController;
