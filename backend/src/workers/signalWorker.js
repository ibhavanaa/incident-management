'use strict';
const { Worker } = require('bullmq');
const { redisConnection, SIGNAL_QUEUE_NAME } = require('../config/redisConfig');
const mongoRepository = require('../repositories/mongoRepository');
const incidentService = require('../services/incidentService');
const debounceManager = require('../utils/debounceManager');
const metricsLogger = require('../utils/metricsLogger');

/**
 * Signal Worker
 *
 * Consumes signal jobs from BullMQ queue.
 * For each signal:
 *   1. Persist raw signal to MongoDB
 *   2. Check debounce window (Redis) for component_id
 *   3a. If active WorkItem exists → link signal, increment count
 *   3b. If no active WorkItem → create new WorkItem, register debounce
 *
 * BullMQ handles retries (3 attempts, exponential backoff) automatically.
 */

let worker = null;

function createSignalWorker() {
  worker = new Worker(
    SIGNAL_QUEUE_NAME,
    async (job) => {
      const signal = job.data;
      const { signal_id, component_id, error_type, message, severity, timestamp, payload } = signal;

      console.log(`[SignalWorker] Processing job ${job.id} | signal=${signal_id} | component=${component_id}`);

      // ── Step 1: Persist raw signal to MongoDB ─────────────────────────
      const savedSignal = await mongoRepository.insertSignal({
        signal_id,
        component_id,
        error_type,
        message,
        severity,
        payload: { ...payload, timestamp },
      });

      // ── Step 2: Check debounce window ─────────────────────────────────
      let workItemId = await debounceManager.getActiveWorkItemId(component_id);

      if (workItemId) {
        // ── 3a: Debounce HIT — link to existing WorkItem ─────────────────
        console.log(
          `[SignalWorker] Debounce HIT for component=${component_id} → WorkItem=${workItemId}`
        );
        await debounceManager.extendWindow(component_id);
        await incidentService.incrementSignalCount(workItemId);
        await mongoRepository.markSignalProcessed(signal_id, workItemId);
      } else {
        // ── 3b: Debounce MISS — create new WorkItem ───────────────────────
        console.log(
          `[SignalWorker] Debounce MISS for component=${component_id} — creating WorkItem`
        );

        const title = `[${severity}] ${error_type} in ${component_id}: ${message.slice(0, 80)}`;
        const workItem = await incidentService.createWorkItem({
          component_id,
          title,
          severity,
        });

        workItemId = workItem.id;

        // Register debounce key
        await debounceManager.setActiveWorkItem(component_id, workItemId);
        await mongoRepository.markSignalProcessed(signal_id, workItemId);
      }

      return { signal_id, work_item_id: workItemId };
    },
    {
      connection: redisConnection,
      concurrency: 5, // Process up to 5 signals simultaneously
    }
  );

  worker.on('completed', (job, result) => {
    console.log(
      `[SignalWorker] Job ${job.id} completed → WorkItem=${result.work_item_id}`
    );
  });

  worker.on('failed', (job, err) => {
    console.error(`[SignalWorker] Job ${job?.id} failed (attempt ${job?.attemptsMade}): ${err.message}`);
    metricsLogger.recordError();
  });

  worker.on('error', (err) => {
    console.error('[SignalWorker] Worker error:', err.message);
  });

  console.log('[SignalWorker] Worker started, listening on queue:', SIGNAL_QUEUE_NAME);
  return worker;
}

async function closeWorker() {
  if (worker) {
    await worker.close();
    console.log('[SignalWorker] Worker shut down gracefully.');
  }
}

module.exports = { createSignalWorker, closeWorker };
