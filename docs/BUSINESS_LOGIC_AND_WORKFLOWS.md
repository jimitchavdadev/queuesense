# Business Logic and Workflows — QueueSense: Patient Flow Optimizer (H03)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Core Domain Workflows
```mermaid
sequenceDiagram
    participant U as User
    participant FE as Frontend
    participant API as Backend API
    participant DB as Database
    U->>FE: Submit domain action / query
    FE->>API: HTTP Request (JSON)
    API->>API: Validate & compute domain rules
    API->>DB: Persist / Query state
    DB-->>API: Rows / Result
    API-->>FE: JSON Response
    FE-->>U: Updated UI state
```

## 2. Implemented Feature Summary
# QueueSense Project Status

- **Current Phase**: Phase 10 — Git Commits, Branch Verification & Handover (Ready)
- **Active Branch**: `dev` (ready to commit and merge into `main`)
- **Last Updated**: 2026-12-20

## Completed Functionality
- NestJS 10 modular API (`auth`, `queue`, `health`, `prisma`) with Prisma ORM + PostgreSQL 16 (`5503`) and Redis 7 (`6383`)
- Triage-aware priority queue (`EMERGENCY=100`, `URGENT=70`, `STANDARD=40`, `ROUTINE=20`) with collision-safe token numbering
- Wait-time estimation, departmental congestion detection, and daily throughput analytics (`waitingTotal`, `inServiceTotal`, `completedToday`, `noShowToday`, `avgWaitMinutes`, `congestedCount`)
- Real-time Socket.IO `queue:updated` broadcasts and BullMQ asynchronous `SMS` + `EMAIL` notification dispatch (`NotificationProcessor`)
- Angular 19 standalone signals UI with throughput KPIs, departmental congestion cards, patient & appointment check-in kiosk, staff console (`Call Next`, `Complete`, `No-Show`, counter selector), and notification dispatch log

## Verified Tests
- Backend Jest unit + live Supertest integration suite (`backend/test/queue.service.spec.ts`, `backend/test/queue.e2e-spec.ts`): **2 suites, 6 tests passed**
- Frontend Angular production build (`ng build`): **passed**
- Frontend Cypress E2E (`frontend/cypress/e2e/queuesense.cy.ts`): **1 passed, 0 failed**

