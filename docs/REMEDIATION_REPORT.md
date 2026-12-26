# Remediation Report — QueueSense

1. Replaced non-atomic `callNext` with `prisma.$transaction` conditional `updateMany({ where: { id, status: WAITING } })` + retry loop (`queue.service.ts`).
2. Upgraded `tokenNumber` entropy to `randomBytes(3)` with `P2002` retry (`queue.service.ts`).
3. Added `ParseUUIDPipe` and `GET /api/queue/health` (`queue.controller.ts`), and restricted Socket.IO CORS origins (`queue.gateway.ts`).
4. Added Angular error handling, `aria-label`s, mobile `minmax(280px, 1fr)`, and `Complete` status visibility guard (`app.component.ts`, `app.component.html`).
5. Added concurrent `call-next` & invalid UUID tests (`queue.e2e-spec.ts`) and verified live browser E2E.
