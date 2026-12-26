# Feature Verification Matrix — QueueSense

| Feature | Requirement | UI | Backend | Database | Tests | Verification | Result | Evidence | Remediation |
|---|---|---|---|---|---|---|---|---|---|
| Health Check | Service health probe | — | `GET /api/queue/health` | — | Live `curl` | `200` `status: ok` | Pass | `task-576` | Added `@Get('health')` |
| Kiosk Check-In | Issue triage-scored token + appointment code + notifications | `app.component.html` | `POST /api/queue/check-in` | `QueueToken`, `NotificationLog` | `queue.e2e-spec.ts`, browser E2E | Browser check-in + `APT-777` + SMS/Email logs | Pass | `task-576` | `randomBytes(3)` + `P2002` retry |
| Triage Priority | `EMERGENCY > URGENT > STANDARD > ROUTINE` ordering | `app.component.html` | `QueueService.callNext` | `QueueToken` (`priorityScore`) | `queue.service.spec.ts`, `queue.e2e-spec.ts` | Verified `EMERGENCY` called before `ROUTINE` | Pass | `queue.e2e-spec.ts` | Atomic `updateMany` inside `$transaction` |
| Staff Call-Next | Authenticated staff claims next waiting token | `app.component.html` | `POST /api/queue/call-next` | `QueueToken` (`IN_SERVICE`) | `queue.e2e-spec.ts`, browser E2E | `401` unauth, concurrent double-call returns 2 distinct tokens | Pass | `queue.e2e-spec.ts` | Conditional `updateMany` + retry loop |
| Token Completion | Mark `COMPLETED` or `NO_SHOW` | `app.component.html` | `PATCH /api/queue/tokens/:id/status` | `QueueToken` (`completedAt`) | `queue.e2e-spec.ts`, browser E2E | `400` invalid UUID, `200` complete + reload | Pass | `queue.e2e-spec.ts`, `task-576` | Added `ParseUUIDPipe` + UI guard on `Complete` |
| Real-Time Sync & Notifications | Socket.IO broadcast + BullMQ notification worker | `app.component.ts` | `QueueGateway`, `NotificationProcessor` | `NotificationLog` | `queue.e2e-spec.ts`, browser E2E | Verified `[EMAIL]` & `[SMS]` dispatch log | Pass | `queue.e2e-spec.ts` | Restricted Socket.IO CORS origins |
