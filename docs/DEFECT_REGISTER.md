# Defect Register — QueueSense

| ID | Description | Severity | Affected Feature | Root Cause | Reproduction | Actual Fix | Verification Test | Status |
|---|---|---|---|---|---|---|---|---|
| QS-001 | Concurrent `callNext` requests can claim the same `WAITING` token | P1 | Call Next | Non-atomic `findFirst` + `update` without `status: WAITING` condition | Two simultaneous `POST /api/queue/call-next` calls | Wrapped in `prisma.$transaction` with conditional `updateMany({ where: { id, status: WAITING } })` + retry | `queue.e2e-spec.ts` concurrent test | Fixed |
| QS-002 | Low-entropy 2-byte `tokenNumber` without collision retry | P1 | Check-In | `randomBytes(2)` without `P2002` handling | High-volume check-ins | Upgraded to `randomBytes(3)` + `P2002` retry loop | `queue.service.ts` | Fixed |
| QS-003 | Missing `ParseUUIDPipe` on token status update & missing health route | P2 | Token Status / Ops | Raw `@Param('id')` passed to Prisma | `PATCH /api/queue/tokens/bad/status` | Added `ParseUUIDPipe` and `GET /api/queue/health` | `queue.e2e-spec.ts` (`400`) | Fixed |
| QS-004 | Wildcard Socket.IO CORS `*` & unhandled RxJS error in `loadBoard()` | P2 | Gateway & Frontend | `cors: { origin: '*' }`; `.subscribe(fn)` without `error` | Inspect `queue.gateway.ts` & `app.component.ts` | Restricted origins to `4103`; added RxJS error handler, `aria-label`s, `minmax(280px, 1fr)`, `Complete` status guard | `task-576` browser E2E | Fixed |
| QS-005 | Static `JWT_SECRET` fallback in `auth.module.ts` & `localStorage` token | P2 | Security | Dev fallback string | Inspect `auth.module.ts` | Documented in `SECURITY_AUDIT.md` | Inspected | Open (Recommended) |
