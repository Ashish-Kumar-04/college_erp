# SchoolOS — System Architecture & Security Blueprint

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Client Layer (PWA - Next.js App Router + Serwist)"]
        UI["Role Panels: /admin /teacher /student /parent"]
        IDB["IndexedDB (Offline Attendance Queue + Cached Timetable/ID)"]
        SW["Serwist Service Worker (App Shell + VAPID Web Push)"]
    end

    subgraph EdgeSecurity["Edge & Middleware Guardrails"]
        MW["Next.js Middleware (Security Headers, CSP, Auth Session, Role Gate)"]
        RL["Upstash Redis (Fixed-Window Rate Limiter)"]
        TS["Cloudflare Turnstile (Public Forms Bot Check)"]
    end

    subgraph Backend["Server Layer (Vercel Serverless / Next.js)"]
        SC["Server Components & Server Actions (Zod + AuthZ)"]
        RH["Route Handlers (/api/*: Webhooks, PDF, Health, Cron)"]
        PDF["Server PDF Engine (ID Cards, Receipts, Report Cards)"]
    end

    subgraph Supabase["Supabase Platform (Free Tier)"]
        AUTH["Supabase Auth (Email/Pass, Magic Link, TOTP MFA, JWT Claims Hook)"]
        PG["Postgres 15+ (RLS FORCED on All Tables + pgsodium/App Envelope)"]
        ST["Supabase Storage (Private Buckets + Short Signed URLs)"]
        RT["Supabase Realtime (RLS-Scoped Notices, Chat, Alerts)"]
        EF["Supabase Edge Functions (Absent Alerts, Fee Reminders, Digests)"]
    end

    subgraph External["Free-Tier Integrations"]
        MAIL["Resend (Transactional) / Brevo (Digest Adapter)"]
        PAY["Razorpay / Stripe (Test Mode + Webhook HMAC)"]
        MON["Sentry (PII-Scrubbed Errors)"]
        GHA["GitHub Actions (CI Scans + 3-Day Keep-Alive Cron)"]
    end

    Client --> MW
    MW --> RL
    MW --> SC
    MW --> RH
    SC --> AUTH
    SC --> PG
    SC --> ST
    RH --> PDF
    RH --> PAY
    RH --> TS
    Client <--> RT
    EF --> PG
    EF --> MAIL
    EF --> SW
    GHA --> RH
    SC --> MON
```

---

## 2. Repository Structure (Clean Modular Next.js Monorepo-Ready Layout)

```text
School_Erp/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Lint, typecheck, unit, RLS pgTAP, Semgrep, Gitleaks, npm audit
│       └── keep-alive.yml         # Every 3 days ping to prevent Supabase 7-day pause
├── docs/                          # Phase 0–8 architecture, PRD, security report, runbooks
├── supabase/
│   ├── config.toml                # Local Supabase config
│   ├── migrations/                # Ordered SQL migrations (schema, RLS, triggers, RPCs)
│   ├── seed.sql                   # Demo school: 2 classes, 20 students, 5 teachers, 10 parents
│   ├── tests/                     # pgTAP RLS isolation & privilege escalation tests
│   └── functions/                 # Edge Functions (absent-alert, weekly-digest, fee-reminder)
├── src/
│   ├── app/
│   │   ├── (public)/              # Landing, login, MFA, admission form, privacy/terms
│   │   ├── (app)/
│   │   │   ├── admin/             # Admin panel routes
│   │   │   ├── teacher/           # Teacher panel routes
│   │   │   ├── student/           # Gen Z Student panel routes
│   │   │   └── parent/            # Parent panel routes
│   │   ├── api/                   # REST endpoints (health, webhooks, pdf, push, uploads, cron)
│   │   ├── manifest.ts            # PWA Web App Manifest
│   │   └── sw.ts                  # Serwist Service Worker
│   ├── components/
│   │   ├── ui/                    # shadcn/ui primitives (customized tokens)
│   │   ├── motion/                # Framer Motion wrappers + reduced-motion guards
│   │   ├── layout/                # BottomNav, Sidebar, CommandPalette (Cmd+K), ChildSwitcher
│   │   └── modules/               # Domain components (attendance, timetable, fees, bento, etc.)
│   ├── lib/
│   │   ├── supabase/              # server.ts, client.ts, admin.ts (server-only!), middleware.ts
│   │   ├── security/              # rate-limit.ts, turnstile.ts, crypto.ts (AES-GCM PII), sanitize.ts, audit.ts
│   │   ├── validators/            # Shared Zod schemas (client forms + server strict validation)
│   │   ├── payments/              # Razorpay + Stripe adapter interface + HMAC verification
│   │   ├── email/                 # Resend + Brevo adapter
│   │   ├── push/                  # Web Push VAPID sender
│   │   ├── pdf/                   # Server-side PDF templates (ID, TC, Receipt, Report Card)
│   │   ├── offline/               # IndexedDB sync queue for offline attendance & timetable cache
│   │   └── i18n/                  # en.json & hi.json typed dictionaries
│   └── types/                     # Generated Supabase DB types + domain DTOs
├── tests/
│   ├── unit/                      # Vitest unit tests (validators, grading, clash detection, crypto)
│   └── e2e/                       # Playwright E2E + security attack/IDOR suites
├── .env.example
├── next.config.ts
└── package.json
```

---

## 3. Security Architecture ("Zero Data Leak" Model)

### A. Database & RLS Defense-in-Depth
1. **RLS Enabled & Forced Everywhere:** Every table in `public` executes `ALTER TABLE ... ENABLE ROW LEVEL SECURITY; ALTER TABLE ... FORCE ROW LEVEL SECURITY;` with **no default permissive policy** (default deny).
2. **Custom Access Token Auth Hook:** Postgres function `custom_access_token_hook(event jsonb)` injects `school_id`, `app_role`, `student_id` (if student), and `staff_id` (if staff) from `profiles` into `app_metadata` JWT claims—never editable by the client.
3. **Hardened `SECURITY DEFINER` Helper Functions** (all with `SET search_path = public, pg_temp`):
   - `current_school_id() -> uuid`
   - `current_role() -> app_role`
   - `is_admin() -> boolean` (`super_admin` or `admin`)
   - `is_teacher_of(p_class_section_id uuid) -> boolean`
   - `is_parent_of(p_student_id uuid) -> boolean`
   - `current_student_id() -> uuid`
4. **Column-Level & Sensitive Field Protection:**
   - Sensitive PII (`phone`, `address`, `govt_id_last4`, `medical_notes`, `counsellor_notes`) stored encrypted using authenticated AES-256-GCM application-envelope encryption (`PII_ENCRYPTION_KEY` in server env, key-version prefixed `v1:...`) + restricted views so list endpoints never leak raw sensitive fields.
   - `service_role` key is strictly imported via `import 'server-only'` in `src/lib/supabase/admin.ts` and never bundled into client chunks.
5. **Immutable Audit Trail:**
   - `audit_logs` table is **append-only** (RLS denies `UPDATE` and `DELETE` for all roles including `admin`).
   - Triggers record all writes on core student/fee/marks/role tables; API middleware logs sensitive PII reads (medical, counsellor, documents, exports) with a SHA-256 hash chain (`prev_hash`, `entry_hash`) for tamper-evidence.

### B. Authentication & Children's Privacy (DPDP / GDPR / COPPA)
- **MFA Enforcement:** Middleware & RLS/App gate enforce `aal2` (TOTP enrolled + verified) for `super_admin`, `admin`, `accountant`, `teacher`, `class_teacher`.
- **Under-18 Student Protection:** Students cannot self-register. Accounts are created either via Admin-approved admission + verified **Parental Consent** (`consents` table with timestamp, IP hash, scope) or Admin bulk import with `must_reset_password = true` on first login.
- **Session Hygiene:** `HttpOnly`, `Secure`, `SameSite=Lax` cookies; 30-min idle warning / configurable timeout; "Sign out all devices" endpoint via `supabase.auth.admin.signOut(userId, 'global')` or `auth.signOut({ scope: 'global' })`.

### C. Application & Storage Hardening
- **Strict Security Headers (`next.config.ts` / `middleware.ts`):**
  - `Content-Security-Policy` (nonce-based scripts or strict self + Turnstile/Supabase/Sentry allow-lists, `frame-ancestors 'none'`, `object-src 'none'`)
  - `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy: camera=(self), microphone=(), geolocation=()` (camera allowed only on same-origin for student homework scan).
- **Private Storage Buckets Only:**
  - `student-docs`, `homework-submissions`, `study-materials`, `school-assets` (all `public: false`).
  - Path convention: `<school_id>/<bucket_scope>/<entity_id>/<uuid>.<ext>`.
  - Uploads issued via signed upload URLs after MIME magic-byte/extension & size validation; downloads via 120s signed URLs after explicit AuthZ check.
- **Zero XSS:** Rich text sanitized via `isomorphic-dompurify`; zero `dangerouslySetInnerHTML`.
- **Zero Student Tracking:** PostHog/Vercel Analytics scripts are explicitly omitted on `/student/*` routes.

---

## 4. Key Architecture Decisions Log

| Decision | Choice | Rationale |
| :--- | :--- | :--- |
| PWA Engine | **Serwist (`@serwist/next`)** | `next-pwa` is abandoned and incompatible with Next.js App Router & Turbopack; Serwist is typed and maintained. |
| Offline Storage | **IndexedDB (`idb`)** | Reliable structured queue for teacher attendance offline mutations and student cached timetable/ID card. |
| PDF Generation | **Server-side (`pdf-lib` / `@react-pdf/renderer`)** | Avoids consuming 1 GB Supabase Storage with static generated receipts/report cards; ensures official watermark & QR integrity. |
| Email Strategy | **Adapter (`Resend` + `Brevo`)** | Resend offers clean transactional templates (100/day); Brevo offers 300/day for digests; interface decouples vendor. |
| Encryption at Rest | **App-level AES-256-GCM envelope + Supabase disk encryption** | Works identically on local Supabase Docker and hosted Supabase Free without complex Vault permission quirks across migrations. |
| UI Motion | **Framer Motion + CSS variables** | Crisp spring micro-interactions with automatic `useReducedMotion()` support for accessibility & battery life. |
