'use strict';
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const { generalLimiter, signalLimiter } = require('./utils/rateLimiter');
const signalController = require('./controllers/signalController');
const incidentController = require('./controllers/incidentController');
const rcaController = require('./controllers/rcaController');
const healthController = require('./controllers/healthController');

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '1mb' }));
app.use(morgan('[:date[iso]] :method :url :status :res[content-length] - :response-time ms'));

// ── Health (no rate limit) ──────────────────────────────────────────────────
app.get('/health', healthController.check);

// ── Apply general rate limiter to all other routes ──────────────────────────
app.use(generalLimiter);

// ── Signal Ingestion ─────────────────────────────────────────────────────────
app.post('/signal', signalLimiter, signalController.ingest);

// ── Incidents ────────────────────────────────────────────────────────────────
app.get('/incidents', incidentController.getAll);
app.get('/incident/:id', incidentController.getById);
app.put('/incident/:id/status', incidentController.updateStatus);

// ── RCA ──────────────────────────────────────────────────────────────────────
app.post('/incident/:id/rca', rcaController.submit);

// ── 404 Handler ──────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found` });
});

// ── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[App] Unhandled error:', err);
  res.status(500).json({ success: false, error: 'An unexpected error occurred' });
});

module.exports = app;
