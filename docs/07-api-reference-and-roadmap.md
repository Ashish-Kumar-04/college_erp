# SchoolOS API Reference & v2 Roadmap

## 1. REST API Endpoints (`src/app/api/`)

All endpoints validate payloads with Zod on the server, enforce strict role/relationship authorization (`requireAuth`), apply Upstash rate limiting where configured, and never trust tenant/user IDs from the client without session/RLS verification.

| Method & Path | Auth / Role Scope | Purpose & Notes |
| :--- | :--- | :--- |
| `GET /api/health/db` | Public / Keep-alive cron | Lightweight database connectivity check used by Playwright `webServer` and `.github/workflows/keep-alive.yml` |
| `GET /api/search` | Authenticated (all panel roles) | Scoped global search across student/notice/class records filtered by RLS |
| `POST /api/auth/complete-reset` | Authenticated user (`must_reset_password`) | Clears forced first-login password reset flag after password update |
| `POST /api/admissions/apply` | Public + Cloudflare Turnstile + Upstash RL | Validates and submits new prospective student admission applications |
| `POST /api/admin/students/import` | `admin`, `super_admin` | Bulk CSV student onboarding with schema validation and rollback safety |
| `GET /api/admin/export` | `admin`, `super_admin`, `accountant` | Formula-injection-safe CSV export (`students`, `attendance`, `fees`, `audit_logs`) with audit logging |
| `POST /api/teacher/attendance` | `teacher`, `class_teacher`, `admin`, `super_admin` | Syncs offline/online daily roll-call attendance (section-scoped check + parent absence notifications) |
| `POST /api/storage/signed-url` | Authenticated (`role`-scoped bucket check) | Issues short-lived signed upload URLs after validating MIME type, byte size, and role bucket permission |
| `GET /api/storage/signed-url` | Authenticated (`fileId` + RLS ownership) | Issues short-lived signed download URLs only for authorized entities (`404` otherwise) |
| `GET /api/pdf/student/[id]` | Role-scoped (`id_card` / `bonafide` / `tc`) | Server-side `pdf-lib` + QR generator (`tc` strictly Admin-only; Students/Parents strictly scoped to own/linked children) |
| `GET /api/pdf/receipt/[id]` | `admin`, `accountant`, or linked `parent`/`student` | Generates PDF fee receipt with verification QR code |
| `GET /api/pdf/report-card/[id]` | `admin`, `teacher`, or linked `parent`/`student` | Generates published/locked exam Report Card PDF via `pdf-lib` |
| `POST /api/payments/create-order` | Linked `parent`, `admin`, `accountant` | Creates idempotent fee payment order via active payment provider adapter |
| `POST /api/payments/simulate-test` | Linked `parent`, `admin`, `accountant` (non-prod / test mode) | Simulates test-mode fee settlement and generates invoice receipt |
| `POST /api/webhooks/payments` | HMAC Signature (`x-razorpay-signature` / Stripe) | Verifies gateway webhook HMAC signature (`401` on invalid/missing) and reconciles payment status |
| `GET / PATCH /api/notifications` | Authenticated (own notifications) | Lists user's in-app notifications and marks items read |
| `POST / DELETE /api/push/subscribe` | Authenticated user | Registers or removes Web Push VAPID browser subscription endpoints |
| `POST /api/cron/weekly-digest` | `Authorization: Bearer <CRON_SECRET>` | Dispatches parent weekly attendance/homework/fee summary digest (`401` without secret) |
| `POST /api/ai/assistant` | Authenticated (`ENABLE_AI_FEATURES=true` only) | Zero-PII flagged assistant (`403` when disabled by default) |

> Server Actions handle form/panel mutations cleanly inside `src/app/(app)/{admin,teacher,student,parent}/**/actions.ts`, each invoking `requireAuth(...)` + Zod validation + `revalidatePath`.

---

## 2. SchoolOS v2 Roadmap

### Milestone 2.1 — Dependency & CSP Modernization
- Upgrade `next` (`15.x -> 16.x`) and `zod` (`3.x -> 4.x`) to clear remaining upstream high audit advisories (`postcss` and `zod` v3 collection checks).
- Migrate Content-Security-Policy from `'unsafe-inline'` scripts to per-request cryptographic nonces via `x-nonce`.

### Milestone 2.2 — Multi-School SaaS Platform
- Leverage existing `school_id` isolation across all 58 tables to launch self-serve multi-tenant school onboarding, custom subdomains (`<slug>.schoolos.app`), per-school branding/themes, and tenant billing quotas.

### Milestone 2.3 — Mobile Native Companion Apps (Expo / React Native)
- Share `src/lib/validators/` Zod schemas and Supabase RLS contracts with iOS & Android Expo apps supporting native APNs/FCM push notifications, biometric unlock, and background offline attendance sync.

### Milestone 2.4 — Smart Campus Extensions
- **Live Transport GPS Telemetry:** Optional low-cost Traccar / MQTT bus driver stream feeding Parent live route ETA maps.
- **Biometric / RFID Gate Bridge:** Webhook adapter ingesting morning gate tap events into daily attendance with instant parent WhatsApp/Push confirmation.
- **Board Exam Statutory Templates:** Configurable CBSE, ICSE, IB, and State Board consolidated mark sheets and UDISE+ bulk XML/CSV exports.
- **Per-Section Community & Clubs:** Teacher-moderated club workspaces, calendar ICS feeds, and digital achievement credential verification URLs.
