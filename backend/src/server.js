'use strict';
require('dotenv').config();

const app = require('./app');
const { connectPostgres } = require('./config/dbConfig');
const { connectMongo } = require('./config/mongoConfig');
const { connectRedis } = require('./config/redisConfig');
const { createSignalWorker, closeWorker } = require('./workers/signalWorker');
const metricsLogger = require('./utils/metricsLogger');

// Load models to register Sequelize associations before sync
require('./models/WorkItem');
require('./models/RCA');
require('./models/Signal');

const PORT = parseInt(process.env.PORT || '3001', 10);

let server;

async function bootstrap() {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║   Incident Management System — Backend Service   ║');
  console.log('╚══════════════════════════════════════════════════╝');

  // ── Connect to all data stores ─────────────────────────────────────────
  console.log('\n[Boot] Connecting to data stores...');
  await connectRedis();
  await connectPostgres();
  await connectMongo();

  // ── Start BullMQ worker ─────────────────────────────────────────────────
  console.log('\n[Boot] Starting signal worker...');
  createSignalWorker();

  // ── Start metrics logger ────────────────────────────────────────────────
  metricsLogger.start();

  // ── Start HTTP server ────────────────────────────────────────────────────
  server = app.listen(PORT, () => {
    console.log(`\n[Boot] ✅ Server listening on http://localhost:${PORT}`);
    console.log(`[Boot] 🔍 Health check: http://localhost:${PORT}/health\n`);
  });
}

// ── Graceful Shutdown ────────────────────────────────────────────────────────
async function shutdown(signal) {
  console.log(`\n[Shutdown] Received ${signal}. Shutting down gracefully...`);

  metricsLogger.stop();

  await closeWorker();

  if (server) {
    server.close(() => {
      console.log('[Shutdown] HTTP server closed.');
      process.exit(0);
    });
    // Force exit after 10s
    setTimeout(() => process.exit(1), 10000);
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('uncaughtException', (err) => {
  console.error('[Fatal] Uncaught exception:', err);
  shutdown('uncaughtException');
});
process.on('unhandledRejection', (reason) => {
  console.error('[Fatal] Unhandled rejection:', reason);
});

bootstrap().catch((err) => {
  console.error('[Boot] Failed to start server:', err);
  process.exit(1);
});
