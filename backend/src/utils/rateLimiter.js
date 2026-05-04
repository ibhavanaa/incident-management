'use strict';
const rateLimit = require('express-rate-limit');

/**
 * General API rate limiter — 200 requests per minute per IP.
 */
const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Please slow down.',
    retryAfter: 60,
  },
  handler: (req, res, next, options) => {
    console.warn(`[RateLimit] General limit hit from IP ${req.ip}`);
    res.status(429).json(options.message);
  },
});

/**
 * Signal ingestion rate limiter — 500 signals per minute per IP.
 * Higher than general since signals are machine-generated bursts.
 */
const signalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Signal ingestion rate limit exceeded. Backoff and retry.',
    retryAfter: 60,
  },
  handler: (req, res, next, options) => {
    console.warn(`[RateLimit] Signal limit hit from IP ${req.ip} — backpressure applied`);
    res.status(429).json(options.message);
  },
});

module.exports = { generalLimiter, signalLimiter };
