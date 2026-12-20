# QueueSense API Reference
Base URL: `http://localhost:8103/api`
- `GET /api/health` — Service healthcheck
- `POST /api/auth/login` / `GET /api/auth/me` — Staff JWT auth
- `GET /api/queue/board` — Live service point analytics, active tokens, and notification logs
- `POST /api/queue/check-in` — Public kiosk check-in (issues token + queues SMS)
- `POST /api/queue/call-next` — (Auth) Calls highest-priority waiting token to a counter
- `PATCH /api/queue/tokens/:id/status` — (Auth) Marks token `COMPLETED` or `NO_SHOW`
