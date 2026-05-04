'use strict';

/**
 * Generic async retry handler with exponential backoff.
 *
 * @param {Function} fn - Async function to retry
 * @param {object} options
 * @param {number} options.maxAttempts - Max retry attempts (default: 3)
 * @param {number} options.baseDelayMs - Base delay in ms (default: 500)
 * @param {number} options.maxDelayMs - Max delay cap in ms (default: 10000)
 * @param {Function} options.onRetry - Optional callback(attempt, error)
 * @returns {Promise<any>} Result of fn()
 */
async function withRetry(fn, options = {}) {
  const {
    maxAttempts = 3,
    baseDelayMs = 500,
    maxDelayMs = 10000,
    onRetry = null,
    label = 'operation',
  } = options;

  let lastError;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;

      if (attempt >= maxAttempts) {
        console.error(`[RetryHandler] "${label}" failed after ${maxAttempts} attempts: ${err.message}`);
        break;
      }

      const delay = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
      const jitter = Math.floor(Math.random() * 200); // ±200ms jitter to avoid thundering herd

      console.warn(
        `[RetryHandler] "${label}" attempt ${attempt}/${maxAttempts} failed: ${err.message}. Retrying in ${delay + jitter}ms...`
      );

      if (onRetry) onRetry(attempt, err);
      await new Promise((r) => setTimeout(r, delay + jitter));
    }
  }

  throw lastError;
}

module.exports = { withRetry };
