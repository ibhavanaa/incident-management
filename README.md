# ⚡ Incident Management System (IMS)

A production-style, containerized Incident Management System demonstrating enterprise-grade patterns for signal ingestion, intelligent incident grouping, state-machine-driven workflows, and mandatory RCA enforcement.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────────────┐
│                     React Frontend  (Vite)                           │
│  Dashboard │ IncidentDetail │ RCAForm │ SignalSimulator │ MetricsBar  │
└────────────────────────┬─────────────────────────────────────────────┘
                         │ REST / HTTP
┌────────────────────────▼─────────────────────────────────────────────┐
│                   Node.js / Express Backend                          │
│                                                                      │
│  Rate Limiter ─► POST /signal ─► [BullMQ Queue] ─► Signal Worker    │
│                                                          │           │
│                                                    DebounceManager   │
│                                                   (Redis 10s TTL)    │
│                                                    │         │       │
│                                             New WorkItem   Link to   │
│                                             + AlertContext  existing  │
│                                                  │                   │
│                          State Machine: OPEN→INVESTIGATING→RESOLVED→CLOSED
│                          RCA Validator: blocks CLOSED if no RCA       │
│                          MTTR Calculator: end_time - start_time      │
└──────────┬──────────────┬──────────────┬─────────────────────────────┘
           │              │              │
    ┌──────▼──────┐ ┌─────▼──────┐ ┌────▼──────┐
    │  MongoDB    │ │ PostgreSQL │ │   Redis   │
    │  (Signals)  │ │ (WorkItems │ │  (Cache + │
    │  Raw events │ │   + RCA)   │ │   Queue)  │
    └─────────────┘ └────────────┘ └───────────┘
```

---

## Tech Stack

| Layer            | Technology            | Reason |
|------------------|-----------------------|--------|
| Backend          | Node.js + Express     | Non-blocking I/O for high-throughput ingestion |
| Async Queue      | BullMQ (Redis-backed) | Production-grade job queue, retry + backpressure |
| Raw Signals      | MongoDB + Mongoose    | Schema-flexible, write-heavy burst handling |
| WorkItems + RCA  | PostgreSQL + Sequelize| ACID transactions, relational integrity |
| Cache + Debounce | Redis + ioredis       | Sub-ms key lookups, queue backend |
| Frontend         | React 18 + Vite       | Fast HMR, component model for dashboards |
| Containers       | Docker Compose        | Multi-service local orchestration |
| Tests            | Jest                  | Unit tests for pure business logic |

---

## Quick Start (Docker)

### Prerequisites
- Docker Desktop running
- Ports free: `3001`, `5173`, `27017`, `5432`, `6379`

### Run the full stack

```bash
git clone <repo>
cd incident_management
docker-compose up --build
```

Services start in order:
1. MongoDB, PostgreSQL, Redis (with health checks)
2. Backend (waits for all 3 DBs to be healthy)
3. Frontend (waits for backend)

### Access

| Service   | URL                          |
|-----------|------------------------------|
| Frontend  | http://localhost:5173         |
| Backend   | http://localhost:3001         |
| Health    | http://localhost:3001/health  |

---

## Local Development (without Docker)

### Prerequisites
- Node.js 20+
- MongoDB, PostgreSQL, Redis running locally (or use Docker for DBs only)

```bash
# Start databases only
docker-compose up mongodb postgres redis -d

# Backend
cd backend
npm install
npm run dev        # nodemon, port 3001

# Frontend (separate terminal)
cd frontend
npm install
npm run dev        # Vite, port 5173
```

---

## API Reference

| Method | Endpoint                 | Description                     |
|--------|--------------------------|---------------------------------|
| POST   | `/signal`                | Ingest a signal (async, 202)    |
| GET    | `/incidents`             | List all incidents               |
| GET    | `/incident/:id`          | Get incident + signals + RCA     |
| PUT    | `/incident/:id/status`   | Transition incident status       |
| POST   | `/incident/:id/rca`      | Submit / update RCA              |
| GET    | `/health`                | System health + metrics          |

### POST /signal — payload
```json
{
  "component_id": "api-gateway",
  "error_type": "TIMEOUT",
  "severity": "P1",
  "message": "Response time exceeded 5000ms",
  "payload": { "region": "us-east-1" }
}
```

### PUT /incident/:id/status — payload
```json
{ "status": "INVESTIGATING" }
```

### POST /incident/:id/rca — payload
```json
{
  "root_cause": "Connection pool exhausted due to slow downstream queries.",
  "fix_applied": "Increased pool size from 10 to 50 and added 5s query timeout.",
  "prevention_steps": "Add alert on pool usage > 80%. Weekly query performance review.",
  "authored_by": "Platform Team"
}
```

---

## Design Patterns

### State Machine (OPEN → INVESTIGATING → RESOLVED → CLOSED)

```
OPEN ──► INVESTIGATING ──► RESOLVED ──► CLOSED
                                        ▲
                                   Requires RCA
```

- Sequential only — no skipping states
- Terminal state: CLOSED (no further transitions)
- CLOSED blocked without complete RCA (`root_cause` + `fix_applied` + `prevention_steps`)

### Strategy Pattern (Alert Severity)

| Severity | Actions |
|----------|---------|
| P0 | `console.error` critical alert, all channels, escalated=true |
| P1 | `console.warn` high alert, Slack + OpsGenie |
| P2 | `console.log` low alert, Jira ticket |

In production: replace with PagerDuty / OpsGenie SDK calls.

---

## Debouncing Logic

```
Signal arrives for component_id X
         │
         ▼
Check Redis: debounce:X  ──exists?──► YES → Link to existing WorkItem
         │                                   Extend TTL by 10s
         NO
         │
         ▼
Create new WorkItem in PostgreSQL
Set Redis key: debounce:X = work_item_id (TTL 10s)
```

**Result**: 50 signals from the same component within 10 seconds → 1 WorkItem.

---

## Backpressure Handling

The system handles load spikes at three levels:

| Layer | Mechanism | Effect |
|-------|-----------|--------|
| HTTP  | `express-rate-limit` (500/min for `/signal`) | Rejects excess with 429 |
| Queue | BullMQ with concurrency=5 | Smooths spike into controlled flow |
| DB    | `withRetry` (3 attempts, exp. backoff + jitter) | Handles transient failures |
| Cache | Redis dashboard cache (30s TTL) | Shields DB from poll storms |

> `/signal` returns **202 Accepted** immediately — the HTTP layer never blocks on DB operations.

---

## Running Tests

```bash
cd backend
npm test
```

Tests cover:
- **RCA validation**: missing fields, empty strings, min-length, null inputs
- **State Machine**: all valid transitions, RCA enforcement, skip/backward blocking, terminal state

---

## Simulating Signal Bursts

### Via UI
1. Open frontend → click **▼ Simulator**
2. Choose component, error type, severity
3. Click **🚀 Send Burst** or **🔄 Debounce Test**

### Via Script
```bash
cd backend
# Default: 50 signals, 3 components
npm run simulate

# Custom: 100 signals, 5 components
node scripts/simulateBurst.js --count=100 --components=5

# Slow burst (100ms between signals)
node scripts/simulateBurst.js --count=30 --delay=100
```

---

## Observability

- **Metrics logger** prints `signals/sec`, `total_signals`, `work_items_created`, `queue_depth`, `errors` every **5 seconds**
- **GET /health** reports live status of PostgreSQL, MongoDB, Redis, and BullMQ queue jobs

---

## Project Structure

```
incident_management/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   ├── scripts/
│   │   └── simulateBurst.js
│   ├── tests/
│   │   ├── rca.test.js
│   │   └── stateMachine.test.js
│   └── src/
│       ├── app.js                          # Express app
│       ├── server.js                       # Bootstrap + graceful shutdown
│       ├── config/
│       │   ├── dbConfig.js                 # Sequelize / PostgreSQL
│       │   ├── mongoConfig.js              # Mongoose / MongoDB
│       │   └── redisConfig.js              # ioredis + BullMQ
│       ├── models/
│       │   ├── WorkItem.js                 # Sequelize model
│       │   ├── RCA.js                      # Sequelize model
│       │   └── Signal.js                   # Mongoose schema
│       ├── patterns/
│       │   ├── state/IncidentStateMachine.js
│       │   └── strategy/
│       │       ├── AlertStrategy.js        # Abstract base
│       │       ├── P0Strategy.js
│       │       ├── P1Strategy.js
│       │       ├── P2Strategy.js
│       │       └── AlertContext.js
│       ├── repositories/
│       │   ├── sqlRepository.js
│       │   ├── mongoRepository.js
│       │   └── cacheRepository.js
│       ├── services/
│       │   ├── signalService.js
│       │   ├── incidentService.js
│       │   └── rcaService.js
│       ├── controllers/
│       │   ├── signalController.js
│       │   ├── incidentController.js
│       │   ├── rcaController.js
│       │   └── healthController.js
│       ├── workers/
│       │   └── signalWorker.js
│       └── utils/
│           ├── rateLimiter.js
│           ├── retryHandler.js
│           ├── metricsLogger.js
│           └── debounceManager.js
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── styles/global.css
        ├── services/apiService.js
        ├── hooks/useApi.js
        ├── components/
        │   ├── MetricsBar.jsx
        │   ├── Dashboard.jsx
        │   ├── IncidentCard.jsx
        │   ├── IncidentDetail.jsx
        │   ├── RCAForm.jsx
        │   └── SignalSimulator.jsx
        └── pages/
            ├── HomePage.jsx
            └── IncidentPage.jsx
```
