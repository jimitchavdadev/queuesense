# QueueSense — Real-Time Hospital Patient Flow & Queue Optimizer

![Angular](https://img.shields.io/badge/Angular-19%20Signals-DD0031?style=flat-square&logo=angular&logoColor=white)
![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?style=flat-square&logo=nestjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=flat-square&logo=socketdotio)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=flat-square&logo=prisma)
![Redis](https://img.shields.io/badge/Redis%20%2B%20BullMQ-7-DC382D?style=flat-square&logo=redis&logoColor=white)

**QueueSense** optimizes outpatient and emergency clinic flow with triage-weighted priority queuing (`EMERGENCY > URGENT > STANDARD > ROUTINE`), real-time **Socket.IO** waiting-room board updates, concurrency-safe staff call-next token dispatch, estimated wait-time analytics, and **BullMQ** notification queuing.

---

## Table of Contents

- [Real-World Problem & Value Proposition](#real-world-problem--value-proposition)
- [Key Capabilities](#key-capabilities)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Major Workflows](#major-workflows)
- [Core Modules & Directory Structure](#core-modules--directory-structure)
- [Database & Data Model Overview](#database--data-model-overview)
- [API & Integration Overview](#api--integration-overview)
- [Authentication & Security Approach](#authentication--security-approach)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Running Automated Tests](#running-automated-tests)
- [Verification Results](#verification-results)
- [Limitations & Known Issues](#limitations--known-issues)
- [Development Roadmap](#development-roadmap)
- [Documentation Index](#documentation-index)
- [Contributing](#contributing)

---

## Real-World Problem & Value Proposition

Hospital reception desks and outpatient waiting rooms suffer from opaque wait times, manual paper tokens, and race conditions when multiple counters call the next patient simultaneously. QueueSense provides:

- **Triage-Priority Ordering**: Composite PostgreSQL index `[servicePointId, status, priorityScore, checkedInAt]` guarantees urgent cases jump ahead of routine check-ins deterministically.
- **Race-Free `callNext` Transactions**: Wraps token selection and conditional `updateMany({ where: { id, status: 'WAITING' } })` inside `prisma.$transaction` with conflict retry so two counters never call the same token.
- **Real-Time Socket.IO Broadcasts**: Immediately pushes queue state mutations to all connected lobby displays and staff consoles.

---

## Key Capabilities

| Capability | Description | Verification Status |
|---|---|---|
| **Kiosk Check-In** | Issue high-entropy queue tokens (`randomBytes(3)` + `P2002` retry) with triage tier selection. | Verified (Jest + Live Browser) |
| **Live Queue Board** | Real-time Socket.IO waiting-room display showing active counters, waiting counts, and wait-time estimates. | Verified (Jest + Live Browser) |
| **Staff Call-Next Console** | Authenticated counter workflow (`Call Next`, `Complete`, `No Show`) guarded against invalid status transitions. | Verified (Jest E2E + Live Browser) |
| **Notification Dispatch Log** | BullMQ async queue logging SMS/email callout notifications (simulated delivery). | Verified (Jest E2E) |

---

## Application Screenshots

Screenshots captured from the live Angular 19 + NestJS + Socket.IO + PostgreSQL application in headless Chromium:

| Live Queue & Kiosk Dashboard | Post Check-In Queue State |
|---|---|
| ![QueueSense Dashboard](docs/assets/screenshots/dashboard.png) | ![QueueSense Check-In](docs/assets/screenshots/queue-workflow.png) |

| Mobile Responsive Layout (`390x844`) |
|---|
| ![QueueSense Mobile](docs/assets/screenshots/mobile-dashboard.png) |

---

## Technology Stack

- **Frontend**: Angular 19 (Standalone Components & Signals), TypeScript 5.6, RxJS 7.8, Socket.IO Client
- **Backend**: NestJS 10, Prisma ORM 5.22, Socket.IO Gateway, BullMQ, Passport JWT, `bcryptjs`, `helmet`
- **Data & Messaging**: PostgreSQL 16 (`5503`), Redis 7 (`6383`)
- **Testing**: Jest, Supertest, Cypress (configured), Playwright Chromium checks

---

## System Architecture

```mermaid
flowchart LR
    UI["Angular 19 UI (:4103)"] -->|REST API| API["NestJS 10 API (:8103/api)"]
    UI <-->|WebSocket Events| WS["Socket.IO Gateway"]
    API --> WS
    API -->|Prisma $transaction| PG[("PostgreSQL 16 (:5503)")]
    API -->|Enqueue Callout| REDIS[("Redis 7 (:6383)")]
    REDIS --> BULL["BullMQ Notification Worker"]
```

---

## Major Workflows

1. **Patient Check-In**:
   - Reception/kiosk submits patient name, service point, and triage priority (`EMERGENCY`, `URGENT`, `STANDARD`, `ROUTINE`).
   - Backend generates a unique token and emits a Socket.IO queue refresh event.
2. **Concurrent Counter Call-Next**:
   - Authenticated staff clicks `Call Next` for a counter; backend selects top-priority `WAITING` ticket and atomically claims it via conditional `updateMany` inside `prisma.$transaction`, queuing a BullMQ notification log.

---

## Core Modules & Directory Structure

```text
queuesense/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma            # ServicePoint, QueueTicket, NotificationLog, StaffUser
│   │   └── seed.ts                  # Demo service points, counters & supervisor user
│   ├── src/
│   │   ├── auth/                    # JWT auth & login controller
│   │   ├── queue/                   # QueueService, QueueController, QueueGateway, BullMQ worker
│   │   └── prisma/                  # PrismaService
│   └── test/                        # queue.service.spec.ts & queue.e2e-spec.ts
├── frontend/
│   └── src/app/                     # Modular Angular 19 Signals UI components & services
├── docs/                            # Audit, architecture, security & test reports
├── docker-compose.yml               # Postgres, Redis, backend, frontend
└── docker-compose.host.yml          # Host-network override
```

---

## Database & Data Model Overview

Defined in `backend/prisma/schema.prisma`:
- `ServicePoint`, `Counter`, `StaffUser`
- `QueueTicket` (indexed on `[servicePointId, status, priorityScore, checkedInAt]`, unique `tokenNumber`)
- `NotificationLog`

---

## API & Integration Overview

- `GET /api/queue/health` — Database & Redis readiness probe
- `POST /api/auth/login` — Staff JWT authentication
- `GET /api/queue/board` — Public waiting-room board state & service point wait estimates
- `POST /api/queue/checkin` — Issue triage-prioritized queue token
- `POST /api/queue/call-next` — Authenticated atomic call-next dispatch (`ParseUUIDPipe` validated)
- `PATCH /api/queue/tickets/:id/status` — Transition ticket (`COMPLETED` / `NO_SHOW`)

---

## Authentication & Security Approach

- **Implemented Controls**: `bcrypt` password hashing, JWT guard on staff endpoints, `helmet()`, global `ValidationPipe`, `ParseUUIDPipe` on ticket/counter UUIDs, and restricted HTTP & Socket.IO CORS (`http://localhost:4103`, `http://127.0.0.1:4103`).
- **Demo Staff Account**: `supervisor@queuesense.local` / `QueueSense!2026`.

---

## Installation & Local Setup

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis

cd backend
npm install
npx prisma generate
npx prisma db push
npm run prisma:seed
cd ..

cd frontend && npm install && cd ..
```

---

## Environment Configuration

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_PORT` | `5503` | PostgreSQL port |
| `REDIS_PORT` | `6383` | Redis port |
| `API_PORT` | `8103` | NestJS HTTP & Socket.IO port |
| `JWT_SECRET` | Dev fallback in `.env.example` | Set strong secret in production |

---

## Running the Application

```bash
# Terminal 1: NestJS backend (http://localhost:8103)
cd backend && npm run start:dev

# Terminal 2: Angular frontend (http://localhost:4103)
cd frontend && npx ng serve --port 4103
```

---

## Running Automated Tests

```bash
# Backend typecheck, build, unit & concurrent E2E tests
cd backend
npm run lint && npm run build
npm test

# Frontend production build
cd ../frontend && npm run build
```

---

## Verification Results

- **Backend Jest Suite (`npm test`)**: `7/7` tests passed across `queue.service.spec.ts` and `queue.e2e-spec.ts` (including concurrent `callNext` contention checks).
- **Frontend Build (`ng build`)**: Succeeded cleanly.
- **Live Browser Verification**: Zero horizontal overflow across `1440x900`, `768x1024`, and `390x844`, and zero console errors.
- **Audit Gate**: **D — Demonstration Ready** (see [FINAL_QUALITY_REPORT.md](docs/FINAL_QUALITY_REPORT.md)).

---

## Limitations & Known Issues

- **Simulated Notifications**: BullMQ notification processor logs SMS/email delivery locally rather than calling an external Twilio/SES provider.
- **Hardcoded Frontend API Base**: Angular service targets `localhost:8103` directly rather than externalized `environment.ts` configuration.
- **Single Staff Role**: Staff endpoints verify JWT authentication without fine-grained supervisor vs. counter-clerk `@Roles` differentiation.
- **Cypress Runner**: Browser verification was performed via headless Chromium Playwright checks; the `cypress` test binary was not executed directly in this environment.

---

## Development Roadmap

1. Externalize API URLs via Angular environment configuration.
2. Add `@Roles` authorization and `@nestjs/throttler` login rate limiting.
3. Wire an actual SMS/SMTP provider adapter into the BullMQ notification worker.

---

## Documentation Index

- [API.md](API.md) · [DATABASE.md](DATABASE.md) · [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) · [DEPLOYMENT.md](DEPLOYMENT.md)
- [Initial Audit Report](docs/AUDIT_REPORT.md) · [Feature Verification Matrix](docs/FEATURE_VERIFICATION_MATRIX.md) · [Defect Register](docs/DEFECT_REGISTER.md)
- [Security Audit](docs/SECURITY_AUDIT.md) · [E2E Test Report](docs/E2E_TEST_REPORT.md) · [Final Quality Report](docs/FINAL_QUALITY_REPORT.md)

---

## Contributing

1. Branch from `dev` (`git checkout -b feat/<topic>`).
2. Keep NestJS and Angular source files modular (`<=200` lines).
3. Run `npm test` (backend) and `ng build` (frontend) before opening a pull request.

## License

Copyright 2026 Jimit Chavda. Licensed under the [Apache License, Version 2.0](LICENSE).
