# SchoolOS — Modern K-12 School ERP

A production-grade, mobile-first, security-hardened K-12 School ERP with 4 role-based panels (**Admin**, **Teacher**, **Student**, **Parent**), built exclusively on verified free-tier infrastructure.

## Phase Progress
- [x] **Phase 0:** Free-tier verification, PRD & user flows, system architecture & security model, design system & wireframes
- [x] **Phase 1:** Postgres schema (58 tables), auth hook + MFA config, forced RLS + 32/32 pgTAP security tests passing (`supabase db lint` 0 warnings)
- [x] **Phase 2:** Next.js 15 App Router foundation, security/CSP middleware, AES-256-GCM PII crypto, TOTP MFA & forced password reset, Admin core (dashboard, academics, students + CSV import + QR ID/Bonafide/TC PDFs, admissions, staff & leaves, clash-protected timetable)
- [x] **Phase 3:** Teacher panel (Today view, 10s offline-capable attendance with IndexedDB sync & parent alerts, homework creation & private file grading, keyboard marks grid + analytics, syllabus tracker, study materials, positive remarks, PTM slots & school-hours moderated messaging)
- [x] **Phase 4:** Student panel (Gen Z Bento Home, streaks & XP, optimistic emoji reactions, 16-week attendance heatmap & offline timetable, camera-scan WebP homework submission, marks/strengths & library, opt-in effort leaderboard, QR Digital ID flip-card, clubs/career, Q&A doubts, private wellbeing/counsellor & DPDP data export)
- [x] **Phase 5:** Parent panel (one-tap multi-child switcher, per-child dashboard, bus tracking-lite, PTM booking, leave, consents, teacher chat), Fees & Payments (Admin invoices/defaulters/offline payments, Razorpay/Stripe test adapter, HMAC webhook, QR Receipt PDFs) & Notifications (in-app, VAPID Web Push, Resend/Brevo email adapter, weekly digest cron & Edge Function)
- [x] **Phase 6:** Operations & Extras (Exam setup, lock & QR Report Card PDFs; Library catalog/issue/return/fines; Transport routes/stops/assignments; Notices & Events/Clubs/Career; SHA-256 Audit Logs viewer & formula-safe CSV exports; School Settings; Confidential Counsellor Wellbeing Desk; Flagged Zero-PII AI helper)
- [x] **Phase 7:** Security hardening, automated scanners, attack E2E tests, final security report ([Security Report](docs/05-security-report.md))
- [x] **Phase 8:** Performance, WCAG 2.1 AA, Serwist PWA, deployment & runbooks ([Deployment Guide](docs/06-deployment-and-runbooks.md), [API & v2 Roadmap](docs/07-api-reference-and-roadmap.md))

## Documentation & Deliverables Index
- [Free-Tier Limits & Workarounds](docs/00-free-tier-limits.md)
- [PRD, Roles & User Flows](docs/01-prd-and-user-flows.md)
- [System Architecture & Security Blueprint](docs/02-architecture.md)
- [Design System, Tokens & Wireframes](docs/03-design-system-and-wireframes.md)
- [ER Diagram, Data Retention & Policy](docs/04-er-diagram-and-data-policy.md)
- [Security Verification Report & Incident Runbook](docs/05-security-report.md)
- [Production Deployment, Backup & Monitoring Runbook](docs/06-deployment-and-runbooks.md)
- [REST API Reference & SchoolOS v2 Roadmap](docs/07-api-reference-and-roadmap.md)

## Quick Start (< 15 Minutes)
```bash
npm ci
cp .env.example .env.local   # fill Supabase keys from `npx supabase start`
npx supabase start
npm run dev
```

## Verification Commands
```bash
npm run typecheck
npm run lint
npm run test:unit
npx supabase db lint
npx supabase test db
npm run build
npm run test:e2e
```
