# QueueSense System Design
- **Triage-Aware Priority Queue**: Tokens are scored (`EMERGENCY=100`, `URGENT=70`, `STANDARD=40`, `ROUTINE=20`) and ordered by `(priorityScore DESC, checkedInAt ASC)`.
- **Congestion & Wait-Time Engine**: Computes `estimatedWaitMinutes = (waitingCount * avgServiceMinutes) / activeCounters` and flags `congested` when `waitingCount >= congestionThreshold`.
- **Real-Time Socket.IO + BullMQ**: Every check-in, call-next, and completion broadcasts `queue:updated` over Socket.IO and enqueues SMS/email notifications via BullMQ.
