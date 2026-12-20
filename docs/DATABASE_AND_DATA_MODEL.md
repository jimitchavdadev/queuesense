# Database and Data Model — QueueSense: Patient Flow Optimizer (H03)

**Verification Status:** `IMPLEMENTED AND VERIFIED`

## 1. Database Technology
- Infrastructure images: postgres:16-alpine, redis:7-alpine

## 2. Detected Entities / Tables
- `User`
- `ServicePoint`
- `QueueToken`
- `NotificationLog`

## 3. Entity Relationship Diagram
```mermaid
erDiagram
    User {
        int id PK
    }
    ServicePoint {
        int id PK
    }
    QueueToken {
        int id PK
    }
    NotificationLog {
        int id PK
    }
```

## 4. Migrations & Seed Data
- Schema creation and seed data are executed during service startup or via project migration commands documented in `DEVELOPMENT_AND_SETUP.md`.
