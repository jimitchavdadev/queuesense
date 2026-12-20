# QueueSense Testing, Roadmap, Decisions & Changelog
- **TESTING.md / ROADMAP.md / DECISIONS.md / CHANGELOG.md** consolidated summary:
  - ADR-001: Triage-weighted priority score + FIFO tie-breaker in PostgreSQL composite index `[servicePointId, status, priorityScore, checkedInAt]`.
  - ADR-002: Socket.IO for sub-second queue board updates + BullMQ for non-blocking SMS/email dispatch.
