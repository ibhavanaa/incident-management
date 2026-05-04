'use strict';
require('dotenv').config();
const { Redis } = require('ioredis');
const { Queue, Worker } = require('bullmq');

const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379', 10),
  password: process.env.REDIS_PASSWORD || 'ims_redis_pass',
  maxRetriesPerRequest: null, // Required for BullMQ
};

// General-purpose Redis client (cache, debounce, dashboard)
const redisClient = new Redis({
  ...redisConnection,
  lazyConnect: true,
});

redisClient.on('connect', () => console.log('[Redis] Client connected.'));
redisClient.on('error', (err) => console.error('[Redis] Client error:', err.message));

// BullMQ signal ingestion queue
const SIGNAL_QUEUE_NAME = 'signal-ingestion';

const signalQueue = new Queue(SIGNAL_QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
    removeOnComplete: { count: 100 },
    removeOnFail: { count: 50 },
  },
});

async function connectRedis() {
  try {
    await redisClient.connect();
    console.log('[Redis] Cache client ready.');
  } catch (err) {
    console.error('[Redis] Failed to connect:', err.message);
    throw err;
  }
}

module.exports = {
  redisClient,
  redisConnection,
  signalQueue,
  SIGNAL_QUEUE_NAME,
  connectRedis,
};
