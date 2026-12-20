# API and Integrations — QueueSense: Patient Flow Optimizer (H03)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. API Architecture
JSON-over-HTTP REST API serving the frontend application and automated test clients.

## 2. Detected Endpoints
- `GET /health`
- `POST /auth/login`
- `GET /auth/me`
- `GET /queue/board`
- `POST /queue/check-in`
- `POST /queue/call-next`
- `PATCH /queue/tokens/:id/status`

## 3. Validation & Error Responses
- Malformed JSON or missing required parameters return `400 Bad Request` or `422 Unprocessable Entity`.
- Missing resources return `404 Not Found`.
