# Independent Software Engineering Audit Report — QueueSense

**Audit Date:** 2026-12-22  
**Branch Audited:** `dev` (commit `d8910ab`) → remediated on `audit/remediation`  
**Scope:** Full-stack discovery, NestJS/Prisma/Socket.IO/BullMQ/Angular verification, concurrency/security audit, and remediation.

## Executive Summary & Baseline Condition
QueueSense implements triage-ordered queueing (`EMERGENCY > URGENT > STANDARD > ROUTINE`), Socket.IO real-time board updates, BullMQ SMS/Email notification logging, and an Angular 19 signals console. Independent verification uncovered:
1. **Concurrent `callNext` Race Condition (`P1`):** `QueueService.callNext` selected the next `WAITING` token with `findFirst` and updated it separately without a transaction or conditional `updateMany({ status: WAITING })`, allowing two simultaneous staff counters to claim the same patient token.
2. **Low-Entropy Token Numbers (`P1`):** `tokenNumber` used `randomBytes(2)` (65,536 values) without `P2002` retry handling.
3. **Missing UUID Validation & Health Endpoint (`P2`):** `PATCH /api/queue/tokens/:id/status` lacked `ParseUUIDPipe`, and `/api/queue/health` did not exist.
4. **Wildcard Socket.IO CORS & Unhandled Angular Board Error (`P2`):** `QueueGateway` used `cors: { origin: '*' }`; `loadBoard()` had no RxJS `error` handler; `Complete` button appeared on `WAITING` tokens; mobile grid `minmax(320px, 1fr)` risked tight fit on 390px screens.
