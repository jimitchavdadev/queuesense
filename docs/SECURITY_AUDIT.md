# Security Audit — QueueSense

- **Verified Controls:** `bcryptjs` password hashing, JWT `JwtAuthGuard` protecting staff `call-next` and `tokens/:id/status`, `helmet()`, `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, `ParseUUIDPipe`, explicit HTTP & Socket.IO CORS allowlist (`localhost:4103`).
- **Unresolved Risks:** No role-based `@Roles` differentiation between `SUPERVISOR`/`TRIAGE_NURSE`/`DESK_AGENT`; static `JWT_SECRET` fallback if env unset; no login rate limiting.
