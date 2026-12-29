# Data Retention, Privacy, and Legal Holds

## GDPR Deletion Windows and PII Scrubbing
Upon receiving a verified right-to-erasure request under GDPR, customer profile records and direct identifiers must be permanently purged from primary production databases within 30 calendar days. Downstream application logs containing email addresses or IP metadata are scrubbed automatically via a regex redaction filter and expire on a rolling 90-day TTL.

## Legal Hold Override Code RET-44
When litigation, regulatory inquiry, or formal audit preservation applies, Legal issues override code `RET-44`. Activating `RET-44` immediately suspends automated TTL pruning and deletion pipelines for the scoped tenant IDs, copying relevant records into write-once WORM storage until Legal explicitly lifts the hold in writing.
