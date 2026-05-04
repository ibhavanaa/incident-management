'use strict';
const { redisClient } = require('../config/redisConfig');

const CACHE_PREFIX = 'ims:cache:';
const DASHBOARD_KEY = `${CACHE_PREFIX}dashboard`;
const INCIDENT_TTL = 30; // seconds

/**
 * Cache Repository — Redis-backed dashboard and incident state cache
 */
const cacheRepository = {
  /**
   * Cache the full incidents list for dashboard (30s TTL)
   */
  async setDashboard(data) {
    await redisClient.set(DASHBOARD_KEY, JSON.stringify(data), 'EX', INCIDENT_TTL);
  },

  async getDashboard() {
    const raw = await redisClient.get(DASHBOARD_KEY);
    return raw ? JSON.parse(raw) : null;
  },

  async invalidateDashboard() {
    await redisClient.del(DASHBOARD_KEY);
  },

  /**
   * Cache an individual incident by ID (30s TTL)
   */
  async setIncident(id, data) {
    const key = `${CACHE_PREFIX}incident:${id}`;
    await redisClient.set(key, JSON.stringify(data), 'EX', INCIDENT_TTL);
  },

  async getIncident(id) {
    const key = `${CACHE_PREFIX}incident:${id}`;
    const raw = await redisClient.get(key);
    return raw ? JSON.parse(raw) : null;
  },

  async invalidateIncident(id) {
    const key = `${CACHE_PREFIX}incident:${id}`;
    await redisClient.del(key);
  },

  /**
   * Persist live metrics for frontend polling
   */
  async setMetrics(stats) {
    await redisClient.set(`${CACHE_PREFIX}metrics`, JSON.stringify(stats), 'EX', 10);
  },

  async getMetrics() {
    const raw = await redisClient.get(`${CACHE_PREFIX}metrics`);
    return raw ? JSON.parse(raw) : null;
  },

  /**
   * Generic get/set/del
   */
  async get(key) {
    const raw = await redisClient.get(`${CACHE_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : null;
  },

  async set(key, value, ttl = 60) {
    await redisClient.set(`${CACHE_PREFIX}${key}`, JSON.stringify(value), 'EX', ttl);
  },

  async del(key) {
    await redisClient.del(`${CACHE_PREFIX}${key}`);
  },

  /**
   * Redis health ping
   */
  async ping() {
    return redisClient.ping();
  },
};

module.exports = cacheRepository;
