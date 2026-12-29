# Database Backups and Disaster Recovery

## Continuous Snapshots and Point-in-Time Recovery
Production Postgres databases ship write-ahead logs (WAL) continuously to immutable object storage, enabling point-in-time recovery (PITR) to any second within the past 35 days. Our contractual Recovery Point Objective (RPO) is 5 minutes, and our Recovery Time Objective (RTO) for regional database loss is 30 minutes.

## Cold Archive Restore Procedure BKP-301
Historical snapshots older than 35 days migrate automatically to encrypted cold glacier storage and can only be rehydrated using runbook code `BKP-301`. Initiating `BKP-301` requires dual approval from Security and the Data Platform Lead, incurs an estimated 4-to-6-hour retrieval delay, and restores strictly into an isolated quarantine VPC for checksum verification before any production data export is permitted.

## Monthly Restore Drills
On the first Tuesday of every month, the infrastructure team runs an automated dry-run restore into an ephemeral sandbox and posts timing metrics to `#ops-reliability`.
