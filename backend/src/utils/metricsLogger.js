'use strict';

/**
 * MetricsLogger
 *
 * Tracks signal ingestion rate and prints stats every 5 seconds.
 * Also tracks queue depth, work items created, and error rates.
 */
class MetricsLogger {
  constructor() {
    this.signalCount = 0;
    this.signalWindowStart = Date.now();
    this.totalSignals = 0;
    this.totalWorkItemsCreated = 0;
    this.totalErrors = 0;
    this.queueDepth = 0;
    this._interval = null;
  }

  start() {
    this._interval = setInterval(() => this._flush(), 5000);
    // Allow process to exit even if interval is active
    if (this._interval.unref) this._interval.unref();
    console.log('[Metrics] Logger started — reporting every 5 seconds.');
  }

  stop() {
    if (this._interval) {
      clearInterval(this._interval);
      this._interval = null;
    }
  }

  recordSignal() {
    this.signalCount++;
    this.totalSignals++;
  }

  recordWorkItemCreated() {
    this.totalWorkItemsCreated++;
  }

  recordError() {
    this.totalErrors++;
  }

  setQueueDepth(depth) {
    this.queueDepth = depth;
  }

  _flush() {
    const now = Date.now();
    const elapsedSec = (now - this.signalWindowStart) / 1000;
    const rate = (this.signalCount / elapsedSec).toFixed(2);

    console.log(
      `[Metrics] ` +
        `signals/sec=${rate} | ` +
        `window_signals=${this.signalCount} | ` +
        `total_signals=${this.totalSignals} | ` +
        `work_items_created=${this.totalWorkItemsCreated} | ` +
        `queue_depth=${this.queueDepth} | ` +
        `errors=${this.totalErrors}`
    );

    // Reset window
    this.signalCount = 0;
    this.signalWindowStart = now;
  }

  getStats() {
    return {
      totalSignals: this.totalSignals,
      totalWorkItemsCreated: this.totalWorkItemsCreated,
      totalErrors: this.totalErrors,
      queueDepth: this.queueDepth,
    };
  }
}

// Singleton
const metricsLogger = new MetricsLogger();
module.exports = metricsLogger;
