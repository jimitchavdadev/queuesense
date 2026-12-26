# End-to-End Test Report — QueueSense

- **Backend Jest (`test/queue.service.spec.ts`, `test/queue.e2e-spec.ts`):** Verified `401` unauth, JWT login, triage priority (`EMERGENCY` before `ROUTINE`), BullMQ notification log (`[EMAIL]`/`[SMS]`), `400` invalid UUID, and concurrent `Promise.all` `call-next` claiming 2 distinct tokens.
- **Browser E2E (`ng serve --port 4103` + NestJS `8103` + Postgres `5503` + Redis `6383`):** Verified patient check-in with `APT-777`, staff login, `Call Next` -> `IN_SERVICE`, `Complete`, Notification Dispatch Log, `page.reload()` persistence, and desktop (`1440x900`), tablet (`768x1024`), mobile (`390x844`) responsive viewports with zero horizontal overflow and zero console/page errors.
