# SchoolOS — Entity-Relationship Diagram, Data Retention & Backup Policy

## 1. Core ER Diagram (Mermaid)

```mermaid
erDiagram
    SCHOOLS ||--o{ PROFILES : has
    SCHOOLS ||--o{ ACADEMIC_YEARS : configures
    SCHOOLS ||--o{ SETTINGS : stores
    SCHOOLS ||--o{ AUDIT_LOGS : logs

    PROFILES ||--o| STAFF : extends
    PROFILES ||--o| STUDENTS : activates
    PROFILES ||--o| GUARDIANS : extends
    PROFILES ||--o{ NOTIFICATIONS : receives
    PROFILES ||--o{ PUSH_SUBSCRIPTIONS : registers
    PROFILES ||--o{ USER_BADGES : earns

    STUDENTS }o--o{ GUARDIANS : "via STUDENT_GUARDIANS"
    STUDENTS ||--o{ ENROLLMENTS : enrolled_in
    STUDENTS ||--o{ ATTENDANCE : tracked
    STUDENTS ||--o{ SUBMISSIONS : submits
    STUDENTS ||--o{ MARKS : scores
    STUDENTS ||--o{ REPORT_CARDS : receives
    STUDENTS ||--o{ INVOICES : billed
    STUDENTS ||--o{ WELLBEING_CHECKINS : logs
    STUDENTS ||--o{ COUNSELLOR_REQUESTS : requests
    STUDENTS ||--o{ CONSENTS : governed_by

    ACADEMIC_YEARS ||--o{ TERMS : contains
    ACADEMIC_YEARS ||--o{ CLASSES : scopes
    CLASSES ||--o{ SECTIONS : splits_into
    CLASSES ||--o{ CLASS_SUBJECTS : maps
    SUBJECTS ||--o{ CLASS_SUBJECTS : assigned
    SECTIONS ||--o{ TEACHER_ASSIGNMENTS : staffed_by
    STAFF ||--o{ TEACHER_ASSIGNMENTS : teaches

    SECTIONS ||--o{ TIMETABLES : schedules
    TIMETABLES ||--o{ PERIODS : defines
    SECTIONS ||--o{ ASSIGNMENTS : receives
    ASSIGNMENTS ||--o{ SUBMISSIONS : collects

    EXAMS ||--o{ EXAM_SUBJECTS : tests
    EXAM_SUBJECTS ||--o{ MARKS : records
    EXAMS ||--o{ REPORT_CARDS : generates

    FEE_STRUCTURES ||--o{ FEE_ITEMS : comprises
    INVOICES ||--o{ PAYMENTS : settled_by
    PAYMENTS ||--o| RECEIPTS : issues

    NOTICES ||--o{ NOTICE_TARGETS : targets
    EVENTS ||--o{ EVENT_SIGNUPS : registers
    THREADS ||--o{ MESSAGES : contains
    LIBRARY_BOOKS ||--o{ LIBRARY_ISSUES : loaned
    TRANSPORT_ROUTES ||--o{ TRANSPORT_STOPS : includes
    TRANSPORT_ROUTES ||--o{ TRANSPORT_ASSIGNMENTS : assigns
```

---

## 2. Sensitive Field Encryption Policy
All columns suffixed with `_enc` (`phone_enc`, `address_enc`, `govt_id_enc`, `medical_notes_enc`, `note_enc`, `message_enc`, `counsellor_notes_enc`, `driver_phone_enc`) are encrypted at rest before storage using **AES-256-GCM** envelope encryption (`v1:<iv_b64>:<tag_b64>:<ciphertext_b64>`).
- Column-level `REVOKE SELECT` prevents raw `authenticated` PostgREST table reads from fetching `govt_id_enc`, `medical_notes_enc`, and `counsellor_notes_enc` directly.
- Authorized access flows through audited server endpoints or `SECURITY DEFINER` RPCs that record `READ_SENSITIVE` entries in `audit_logs`.

---

## 3. Data Retention & Archival Policy (500 MB Free-Tier Guardrail)

| Data Category | Active Retention | Archival / Purge Rule | Legal / Compliance Basis |
| :--- | :--- | :--- | :--- |
| **Financial Records** (`invoices`, `payments`, `receipts`, `concessions`) | 8 Years | Never hard-deleted; exported annually to cold JSONL/CSV | Accounting / tax compliance |
| **Audit Logs** (`audit_logs`) | 180 Days hot | Exported monthly (`archive_old_operational_data()`) before pruning `READ_SENSITIVE` > 90d & write logs > 180d | Security forensics + 500 MB cap |
| **Notifications** (`notifications`) | 60 Days (read) / 180 Days (unread) | Purged by `purge_expired_notifications()` cron | DB bloat prevention |
| **Soft-Deleted Non-Financial Rows** (`deleted_at IS NOT NULL`) | 30-Day grace window | Hard-purged after 30 days (excluding students/invoices/marks/audit) | Right to erasure (DPDP/GDPR) |
| **Wellbeing Check-ins & Counsellor Notes** | Academic Year + 1 Year | Anonymized or purged upon student graduation / withdrawal | Children's data minimization |
| **Student Account Deletion Request** | 15-Day verification | Anonymizes PII (`phone_enc`, `address_enc`, `govt_id_enc`), retains anonymized academic/financial ledger IDs where legally mandated | India DPDP Act 2023 / GDPR Art. 17 |

---

## 4. Backup & Restore Procedure
1. **Automated / Manual Logical Backup:** Run `scripts/backup-db.ps1` (or `scripts/backup-db.sh` in CI/Linux) using `pg_dump --schema=public --no-owner --format=custom` (or plain SQL compressed with gzip) to create timestamped encrypted archives.
2. **CSV/JSON Data Export per School:** Server export endpoint/RPC `export_school_snapshot()` exports logical tables for portability.
3. **Restore Verification:** Test restore quarterly into a local Docker Supabase instance (`psql` / `pg_restore`) and run `supabase test db` to verify schema + RLS parity.
