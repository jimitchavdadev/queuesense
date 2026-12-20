# Development and Setup — QueueSense: Patient Flow Optimizer (H03)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Environment Variables (`.env.example`)
- `POSTGRES_USER`
- `POSTGRES_PASSWORD`
- `POSTGRES_DB`
- `POSTGRES_PORT`
- `REDIS_PORT`
- `API_PORT`
- `DATABASE_URL`
- `REDIS_HOST`
- `REDIS_PORT_CLIENT`
- `JWT_SECRET`
- `WEB_PORT`
- `API_BASE_URL`

## 2. Setup Instructions (from `README.md`)
# QueueSense: Patient Flow Optimizer

QueueSense reduces hospital waiting times and exposes departmental congestion through live queue tokens, triage-aware priority rules (`EMERGENCY > URGENT > STANDARD > ROUTINE`), waiting-time estimates, appointment check-in, a staff call-next console, Socket.IO real-time updates, and BullMQ SMS/email notification dispatch.

## Technology Stack
- **Frontend**: Angular 19 (Standalone Signals), TypeScript, RxJS, Socket.IO Client
- **Backend**: NestJS 10, Prisma ORM, Socket.IO Gateway, BullMQ
- **Data & Messaging**: PostgreSQL 16 (`5503`), Redis 7 (`6383`)
- **Testing**: Jest + Supertest, Cypress E2E

## Quick Start
```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.host.yml up -d postgres redis
cd backend && npm install && npx prisma generate && npx prisma db push && npm run prisma:seed && npm run start:dev
cd ../frontend && npm install && npx ng serve --port 4103
```
Demo staff login: `supervisor@queuesense.local` / `QueueSense!2026`.

