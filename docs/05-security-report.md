# SchoolOS Security Verification Report & Incident Response Runbook

**Date:** 2026-12-22
**Target:** SchoolOS K-12 Multi-Role ERP (`d:\School_Erp`)
**Compliance Scope:** Children's educational & sensitive personal data (India DPDP Act 2023, GDPR Art. 8/32, COPPA principles)

---

## 1. Automated Security Verification Matrix (Section 7E)

| Check | Tool / Suite | Status | Observed Evidence (Local Verification) |
| :--- | :--- | :--- | :--- |
| **1. Database Schema & PL/pgSQL Lint** | `npx supabase db lint` | **PASS** | `No schema errors found` (`{"results":[],"message":"db lint"}`) |
| **2. Database Forced RLS & Tenant/Role Isolation** | `npx supabase test db` (`supabase/tests/01_rls_isolation_test.sql`) | **PASS** | `Files=1, Tests=32` — `Result: PASS` |
| **3. Postgres Security Advisor Checks** | SQL catalog inspection (`pg_class`, `pg_proc`, `role_table_grants`) | **PASS** | `total_public_tables=58`, `tables_without_forced_rls=0`, `sec_definer_without_search_path=0`, `anon_table_grants=0`, `views_without_security_invoker=0` |
| **4. Static Type & Lint Checks** | `npm run typecheck`, `npm run lint` | **PASS** | `tsc --noEmit` exit `0`; `next lint` `No ESLint warnings or errors` |
| **5. Unit Security & Validator Suite** | `npm run test:unit` (Vitest) | **PASS** | `Test Files 6 passed (6)`, `Tests 22 passed (22)` (includes AES-256-GCM crypto, Zod validators, teacher/student/parent/phase6 access controls) |
| **6. XSS / Dangerous Sink Scan** | PowerShell `Select-String` across `src/` & `supabase/functions/` | **PASS** | 0 matches for `dangerouslySetInnerHTML`, `eval(`, `new Function(` |
| **7. Security Headers & Hardening** | Playwright Spec 1 (`tests/e2e/security-attack.spec.ts`) | **PASS** | `x-frame-options: DENY`, `x-content-type-options: nosniff`, `referrer-policy: strict-origin-when-cross-origin`, `content-security-policy` includes `frame-ancestors 'none'`, `permissions-policy` restricts `camera=(self), microphone=(), geolocation=()`, `x-powered-by` omitted; HSTS enabled when `NODE_ENV === "production"` |
| **8. Pen-Test Style E2E Attack Suite** | `npm run test:e2e` (Playwright, Chromium headless vs production build) | **PASS** | `5 passed (8.3s)`: Spec 1 (Headers), Spec 2 (Unauth blocks `/admin`, `/teacher`, `/student`, `/parent` -> 307/308 `/login`; protected APIs -> `401`; forged webhook & unauth cron -> `401`), Spec 3 (Student 1 blocked from `/admin`/`/teacher`/`/parent`, Student 2 ID Card IDOR -> `404`, self TC escalation -> `403`, admin CSV export -> `403`, attendance mark -> `403`, signed-URL guessing -> `404`, teacher bucket upload -> `403`), Spec 4 (Parent 1 multi-child switch to Student 11 works, Student 2 `?child=` IDOR blocked, Student 2 invoice pay & PDF IDOR -> `404`), Spec 5 (Teacher 1 of 10-A blocked from `/admin/wellbeing` and marking Class 9-A attendance -> `403`) |
| **9. Dependency Audit (Production)** | `npm audit --omit=dev` | **WARN (Accepted / Scheduled)** | `0 critical`; `3 vulnerabilities (1 moderate, 2 high)`: transitive `postcss <=8.5.22` via `next@15` (fix requires breaking upgrade to `next@16.5.3`) and `zod <4.6.6` (currently `zod@^3.24.3`; fix requires breaking upgrade to `zod@4.6.7`). No `devDependencies` shipped to production runtime. |
| **10. CI Pipeline Gates (Remote GitHub Actions)** | `.github/workflows/ci.yml` | **CONFIGURED (Runs on GitHub push/PR)** | Configures merge-blocking jobs for Typecheck, Lint, Vitest, `npm audit --omit=dev --audit-level=high`, Next build, Supabase `db lint` + `pgTAP`, Playwright E2E, `gitleaks/gitleaks-action@v2`, `semgrep/semgrep` (`p/owasp-top-ten`, `p/nextjs`), CodeQL (`javascript-typescript`), and OWASP ZAP baseline (`zaproxy/action-baseline@v0.14.0` when `vars.STAGING_URL` is set). Not executed locally offline. |
| **11. Automated Dependency Maintenance** | `.github/dependabot.yml` | **CONFIGURED** | Weekly dependency PRs for `npm` and `github-actions` |

---

## 2. Architecture Security Controls Summary

1. **Zero-Trust Database Access:** All 58 tables in `public` have `FORCE ROW LEVEL SECURITY` enabled. Direct `anon` table grants are `0`. Sensitive PII columns (`govt_id_enc`, `medical_notes_enc`, `base_salary_paise`, `counsellor_notes_enc`) are restricted via column-level `GRANT SELECT` and read only through `SECURITY DEFINER` audited RPCs with fixed `search_path`.
2. **Application Envelope Encryption:** Protected student/guardian/counsellor fields use AES-256-GCM (`v1:...`) via `PII_ENCRYPTION_KEY` stored strictly server-side.
3. **Immutable Tamper-Evident Auditing:** `audit_logs` uses SHA-256 hash chaining triggers across sensitive reads and writes.
4. **Authentication & MFA Enforcement:** `src/lib/supabase/middleware.ts` enforces role-panel isolation using `public.profiles`, blocks unauthenticated requests, enforces `must_reset_password` redirects to `/reset-password`, and requires TOTP `aal2` MFA on `/mfa` for privileged roles (`super_admin`, `admin`, `accountant`, `teacher`, `class_teacher`).
5. **Private Storage & Abuse Controls:** All 4 Supabase Storage buckets are private with short-lived signed URLs after entity/role validation; payment webhooks validate HMAC signatures; cron routes require Bearer `CRON_SECRET`.

---

## 3. Residual Risks & Mitigations

| Risk | Severity | Impact | Mitigation / Action Plan |
| :--- | :--- | :--- | :--- |
| **`zod@3.x` (`<4.6.6`) & `postcss` (`next@15`) advisories** | High (upstream tooling/parsing) | Overly large nested payloads or source-map path traversal edge cases in build tooling | Mitigated at runtime by strict request body size limits, Zod schema max-length/max-array bounds, and strict CSP. Schedule Next.js 16 + Zod 4 major upgrade in v1.1 after full regression testing; note CI currently enforces `--audit-level=high` and will require either completing that major upgrade or scoping an audit waiver before main merge. |
| **`unsafe-inline` in Next.js CSP `script-src` / `style-src`** | Low–Medium | Needed for static inline hydration scripts without per-request cryptographic nonces | Output encoding + React escaping + zero `dangerouslySetInnerHTML` + strict server Zod validation eliminate HTML injection vectors; upgrade to per-request CSP nonces in v2. |
| **Vercel Hobby Non-Commercial Policy** | Operational / Licensing | Vercel Hobby is strictly for personal/non-commercial evaluation | Upgrade to Vercel Pro or self-host (e.g., Cloudflare Pages / Docker VPS) before live commercial school onboarding. |
| **Staging DAST & Secret/SAST Scanners Require GitHub CI** | Verification Gap (Local) | Gitleaks, Semgrep, CodeQL, and OWASP ZAP live in `.github/workflows/ci.yml` and did not run locally without a GitHub runner / staging URL | Push branch to GitHub with `STAGING_URL` repository variable configured to verify all cloud security jobs green before production cutover. |
| **External Env Keys in Local Dev** | Configuration | Turnstile, Upstash Redis, Sentry, Resend, and live payment keys default gracefully to dev/test bypasses when unset | Enforce non-empty production env checklist (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `UPSTASH_REDIS_REST_*`, `PII_ENCRYPTION_KEY`, `CRON_SECRET`, `PAYMENT_WEBHOOK_SECRET`) before deployment. |

---

## 4. Incident Response & Breach Notification Runbook

### Phase 1: Containment (T + 0 to 1 Hour)
1. **Verify & Triage:** Confirm alert from Sentry, Supabase logs, or `audit_logs` hash-chain mismatch (`Admin -> Operations -> Audit Logs`). Identify affected `school_id`, roles, and attack vector (compromised session, leaked key, bucket misconfiguration).
2. **Revoke Credentials Immediately:**
   - Rotate `SUPABASE_SERVICE_ROLE_KEY`, `PII_ENCRYPTION_KEY` (keeping previous version key ID for decrypting archived rows during re-encryption), `CRON_SECRET`, `PAYMENT_WEBHOOK_SECRET`, and Resend/Upstash keys in Vercel & Supabase Dashboards.
   - Force sign-out of compromised accounts via Supabase Auth Admin (`auth.admin.signOut(userId, 'global')`) and revoke TOTP factors if an admin account was phished.
3. **Isolate Endpoint / Feature:** Set `ENABLE_AI_FEATURES=false` or disable affected route handler / put Vercel into maintenance protection if active exfiltration continues.

### Phase 2: Investigation & Forensics (T + 1 to 12 Hours)
1. **Export Immutable Evidence:** Snapshot `audit_logs` and Postgres backups (`scripts/backup-db.sh` / `scripts/backup-db.ps1`) before any remediation SQL.
2. **Scope Exposed Children's Data:** Determine whether encrypted (`_enc`) or plaintext tables, Storage signed URLs, or only metadata were accessed. Check hash-chain continuity on `audit_logs`.

### Phase 3: Notification & Compliance (T <= 72 Hours)
Because SchoolOS processes K-12 minor records, treat any confirmed PII disclosure as high-priority:
1. **Regulators (India DPDP Act 2023 / CERT-In / GDPR Art. 33):**
   - Notify **CERT-In** within **6 hours** of noticing eligible cybersecurity incidents (per CERT-In 2022 Directions).
   - Notify the **Data Protection Board of India** (DPDP Act) and/or **GDPR Supervisory Authority** within **72 hours** of becoming aware of a personal data breach.
2. **School Leadership & Affected Families:**
   - Notify School Principal / Data Protection Officer immediately upon confirmed unauthorized access to student/guardian/counsellor data.
   - Issue written breach notice to each affected parent/guardian explaining: what categories of data were affected, whether encrypted fields remained protected (`PII_ENCRYPTION_KEY` uncompromised), immediate actions taken, and password/MFA reset instructions.

### Phase 4: Eradication & Post-Mortem (T + 24 Hours to 7 Days)
1. Patch root cause, add a regression test in `supabase/tests/` (pgTAP) or `tests/e2e/security-attack.spec.ts`, and verify full CI pipeline green.
2. Re-encrypt sensitive `_enc` records if `PII_ENCRYPTION_KEY` rotation was required.
3. Publish internal blameless post-mortem updating preventive controls and monitoring alerts.
