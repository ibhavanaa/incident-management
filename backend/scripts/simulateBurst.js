#!/usr/bin/env node
'use strict';

/**
 * Signal Burst Simulator
 *
 * Simulates high-volume signal ingestion to test:
 *  1. Debouncing: multiple signals → 1 WorkItem per component_id
 *  2. Rate limiting behavior
 *  3. Async queue processing under load
 *
 * Usage:
 *   node scripts/simulateBurst.js [--count=50] [--components=3] [--delay=0]
 */

const http = require('http');

const API_HOST = process.env.API_HOST || 'localhost';
const API_PORT = process.env.API_PORT || 3001;

// Parse CLI args
const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace('--', '').split('=');
    return [k, v];
  })
);
const TOTAL_SIGNALS = parseInt(args.count || '50', 10);
const COMPONENT_COUNT = parseInt(args.components || '3', 10);
const DELAY_MS = parseInt(args.delay || '0', 10);

const COMPONENTS = Array.from({ length: COMPONENT_COUNT }, (_, i) => `service-${String.fromCharCode(65 + i)}`);
const ERROR_TYPES = ['CRASH', 'TIMEOUT', 'MEMORY_LEAK', 'CONNECTION_ERROR', 'AUTH_FAILURE', 'DEGRADED'];
const SEVERITIES = ['P0', 'P1', 'P2'];

function randomChoice(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function postSignal(payload) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify(payload);
    const req = http.request(
      {
        hostname: API_HOST,
        port: API_PORT,
        path: '/signal',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
        },
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          resolve({ status: res.statusCode, body: data });
        });
      }
    );
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function main() {
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║         IMS — Signal Burst Simulator             ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`\nConfig:`);
  console.log(`  Target: http://${API_HOST}:${API_PORT}/signal`);
  console.log(`  Signals to send: ${TOTAL_SIGNALS}`);
  console.log(`  Components: ${COMPONENTS.join(', ')}`);
  console.log(`  Delay between signals: ${DELAY_MS}ms`);
  console.log(`\nExpected debounce behavior:`);
  console.log(`  → All signals for same component within 10s should link to 1 WorkItem\n`);

  const stats = { sent: 0, success: 0, failed: 0, rateLimited: 0 };
  const startTime = Date.now();

  const promises = [];

  for (let i = 0; i < TOTAL_SIGNALS; i++) {
    const component_id = randomChoice(COMPONENTS);
    const error_type = randomChoice(ERROR_TYPES);
    const severity = randomChoice(SEVERITIES);

    const payload = {
      component_id,
      error_type,
      severity,
      message: `Simulated ${error_type} on ${component_id} — burst signal #${i + 1}`,
      timestamp: new Date().toISOString(),
      payload: { simulation: true, index: i },
    };

    const task = postSignal(payload).then(({ status, body }) => {
      stats.sent++;
      if (status === 202) {
        stats.success++;
        process.stdout.write('.');
      } else if (status === 429) {
        stats.rateLimited++;
        process.stdout.write('R');
      } else {
        stats.failed++;
        process.stdout.write('✗');
      }
    }).catch(() => {
      stats.failed++;
      process.stdout.write('E');
    });

    promises.push(task);

    if (DELAY_MS > 0) await sleep(DELAY_MS);
  }

  await Promise.all(promises);

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(2);
  const rps = (TOTAL_SIGNALS / elapsed).toFixed(1);

  console.log(`\n\n══ Results ══════════════════════════════`);
  console.log(`  Total sent    : ${stats.sent}`);
  console.log(`  Accepted (202): ${stats.success}`);
  console.log(`  Rate limited  : ${stats.rateLimited}`);
  console.log(`  Errors        : ${stats.failed}`);
  console.log(`  Elapsed       : ${elapsed}s`);
  console.log(`  Rate          : ${rps} signals/sec`);
  console.log(`\n  Check /incidents to verify debounce grouping.`);
  console.log(`  Expected: ≤ ${COMPONENT_COUNT} WorkItems created (1 per component)\n`);
}

main().catch(console.error);
