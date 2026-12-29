# Support Escalation and On-Call Policy

## Severity Levels and Initial Response SLAs
Support tickets and production alerts are triaged into four severities:
- **SEV-1 (Critical Outage):** Complete service downtime or confirmed data exposure. Initial human acknowledgment SLA is 15 minutes, 24x7, with status updates every 30 minutes.
- **SEV-2 (Major Degradation):** Core feature impaired for multiple customers with no workaround. Initial response SLA is 1 hour.
- **SEV-3 (Minor Defect):** Non-blocking bug affecting a single workspace. Response within 1 business day.
- **SEV-4 (General Inquiry):** How-to questions or documentation feedback. Response within 2 business days.

## Paging Tree and On-Call Handoff
Primary on-call rotations run Monday 09:00 UTC to the following Monday 09:00 UTC. Unacknowledged SEV-1 pages escalate automatically to the secondary engineer after 10 minutes and to the Engineering Manager after 20 minutes. Outgoing engineers must summarize open alerts, noisy dashboards, and pending customer follow-ups during the 15-minute Monday handoff meeting.
