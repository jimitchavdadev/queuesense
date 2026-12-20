# QueueSense Database Schema
- `User`: Staff operators (`SUPERVISOR`, `TRIAGE_NURSE`, `DESK_AGENT`).
- `ServicePoint`: Clinic/triage stations (`ED-TRG`, `OPD-CAR`, `LAB-PHL`) with `avgServiceMinutes`, `activeCounters`, `congestionThreshold`.
- `QueueToken`: Patient check-in tokens with `triage`, `priorityScore`, `status`, `counterName`.
- `NotificationLog`: BullMQ-dispatched SMS/email notification audit log.
