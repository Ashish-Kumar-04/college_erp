# SchoolOS Production Deployment, Backup & Monitoring Runbook

This guide deploys **SchoolOS** end-to-end on verified **free-tier infrastructure** (Supabase Free + Vercel Hobby + Upstash Free + Cloudflare Turnstile Free + Resend/Brevo Free + Sentry Free + GitHub Actions).

> **Licensing Note:** Vercel Hobby is strictly for personal, non-commercial evaluation. Switch to Vercel Pro or self-host via Docker/Cloudflare before live commercial school operations.

---

## 1. Local Setup in Under 15 Minutes

Prerequisites: Node.js `>=20`, Docker Desktop running, Git.

```bash
git clone <your-repo-url> schoolos
cd schoolos
npm ci
cp .env.example .env.local
```

1. Start local Supabase (Postgres, Auth, Storage, Studio):
   ```bash
   npx supabase start
   ```
   Copy the printed `anon key` and `service_role key` into `.env.local` (`NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`).
2. Generate encryption and cron secrets in `.env.local`:
   ```bash
   node -e "console.log('PII_ENCRYPTION_KEY=' + require('crypto').randomBytes(32).toString('hex'))"
   node -e "console.log('CRON_SECRET=' + require('crypto').randomBytes(24).toString('hex'))"
   ```
3. Run database checks + start Next.js dev server:
   ```bash
   npx supabase test db
   npm run dev
   ```
4. Open `http://localhost:3000/login` and sign in with demo accounts (password `DemoPass#2026`, documented in `supabase/seed.sql`):
   - Admin: `admin@svps.edu.in`
   - Teacher: `teacher1@svps.edu.in`
   - Student: `student1@svps.edu.in`
   - Parent: `parent1@svps.edu.in`

---

## 2. Production Cloud Provisioning

### Step A — Supabase Cloud Project (Free Tier: 500 MB DB, 1 GB Storage, 50k MAU)
1. Create a Supabase project in your nearest region (e.g., `ap-south-1` Mumbai).
2. Link CLI and push all 6 migrations:
   ```bash
   npx supabase link --project-ref <YOUR_PROJECT_REF>
   npx supabase db push
   ```
3. **Register Custom Access Token Auth Hook:**
   - Supabase Dashboard -> **Authentication -> Hooks -> Custom Access Token** -> Select schema `public`, function `custom_access_token_hook`.
4. **Harden Auth Settings:**
   - **Authentication -> Providers -> Email:** Enable Email, enable strong password rules (min 10 chars + complexity + HaveIBeenPwned leaked-password check).
   - **Authentication -> MFA:** Enable **TOTP**. Privileged roles (`super_admin`, `admin`, `accountant`, `teacher`, `class_teacher`, `counsellor`, `librarian`, `transport_manager`) are gated to `aal2` by `src/lib/supabase/middleware.ts`.
5. **Deploy Weekly Digest Edge Function:**
   ```bash
   npx supabase functions deploy weekly-digest --no-verify-jwt
   npx supabase secrets set APP_URL="https://your-school.vercel.app" CRON_SECRET="<YOUR_CRON_SECRET>"
   ```

### Step B — Free-Tier Supporting Services
1. **Upstash Redis (Rate Limiting):** Create free database -> set `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`.
2. **Cloudflare Turnstile (Bot Protection):** Add widget for your domain -> set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` & `TURNSTILE_SECRET_KEY`.
3. **Web Push (VAPID):** Generate free keypair (`npx web-push generate-vapid-keys`) -> set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`.
4. **Email (Resend / Brevo):** Verify sending domain -> set `RESEND_API_KEY` (or `BREVO_API_KEY`) and `EMAIL_FROM`.
5. **Payments (Test Mode -> Live):** Set `PAYMENT_PROVIDER="razorpay"` (or `"stripe"`), test keys, and webhook secret pointing `/api/webhooks/payments`.
6. **Sentry (Free Error Monitoring):** Create Next.js project -> set `NEXT_PUBLIC_SENTRY_DSN` & `SENTRY_AUTH_TOKEN`.

### Step C — Vercel Deployment & GitHub CI Secrets
1. Import repository into Vercel -> add all server-only env vars (`SUPABASE_SERVICE_ROLE_KEY`, `PII_ENCRYPTION_KEY`, `CRON_SECRET`, `PAYMENT_WEBHOOK_SECRET`, etc. **without** `NEXT_PUBLIC_` prefix).
2. Add GitHub Actions repository variables & secrets:
   - `vars.APP_URL`: Production URL (triggers 3-day `keep-alive.yml` cron so Supabase Free never pauses after 7 days inactivity).
   - `vars.STAGING_URL`: Staging URL (triggers OWASP ZAP baseline scan on `main` pushes).
   - `secrets.CRON_SECRET`: Matches Vercel `CRON_SECRET`.

---

## 3. Backup, Restore & Storage Archival Runbook

### Automated & Manual Database Backups
- **Windows:** `npm run db:backup` (runs `scripts/backup-db.ps1`)
- **Linux / macOS:** `./scripts/backup-db.sh`

Both scripts create timestamped compressed pg_dump files in `backups/` (gitignored). Store encrypted off-site copies weekly (e.g., encrypted zip to school Google Drive / Backblaze B2).

### Point-in-Time Restore Drill
```bash
psql "$SUPABASE_DB_URL" -f backups/schoolos-YYYYMMDD-HHMMSS.sql
```
Always test restores against a staging branch first and verify row counts + `audit_logs` hash chain continuity (`SELECT count(*) FROM public.audit_logs;`).

### Free-Tier Capacity Workarounds (500 MB DB / 1 GB Storage)
- **Client WebP Compression:** `src/lib/offline/image-compress.ts` compresses student homework photos cleanly before upload.
- **Data Retention & Archival:** Archive completed academic years > 2 years old to compressed offline exports (`/api/admin/export`) before soft-deleting stale temporary files.
- **Anti-Pause Keep-Alive:** `.github/workflows/keep-alive.yml` calls `/api/health/db` every 3 days (`0 4 */3 * *`).

---

## 4. Monitoring & Operations Checklist
- **Health Endpoint:** `GET /api/health/db` (authenticated with `Bearer $CRON_SECRET` in cron, or public status check) monitors database reachability.
- **Audit Logs:** Review daily anomalies via **Admin -> Operations -> Audit Logs** or Sentry issue alerts.
- **CI Gates:** Inspect `.github/workflows/ci.yml` on every PR — Typecheck, Lint, Vitest, Production Build, Supabase `db lint`, `pgTAP`, Playwright Attack Suite, Gitleaks, Semgrep, and CodeQL must stay green.

---

## 5. Native Android & iOS Mobile Builds (Capacitor)

SchoolOS packages all 50 App Router routes, Server Actions, and Auth cookies into a native mobile shell (`edu.svps.schoolos`) via [capacitor.config.ts](../capacitor.config.ts) and [capacitor-bridge.tsx](../src/components/mobile/capacitor-bridge.tsx).

### Option A — Free Cloud APK Build (No Android Studio Needed)
1. Push your repo to GitHub with `vars.APP_URL` set to your deployed HTTPS SchoolOS URL.
2. Run **Actions -> Mobile APK Build (Capacitor Android)** (or push changes in `android/`).
3. Download the compiled `schoolos-android-debug-apk` (`app-debug.apk`) artifact directly from GitHub Actions.

### Option B — Local Android Studio / Emulator
```powershell
$env:CAPACITOR_SERVER_URL="http://10.0.2.2:3000"   # Android emulator localhost bridge
npx cap sync android
npm run mobile:android
```
Build or run on emulator/phone from Android Studio (`android/`).

### Option C — iOS App Store / Simulator (macOS + Xcode Required)
```bash
CAPACITOR_SERVER_URL="https://your-school.vercel.app" npx cap add ios
CAPACITOR_SERVER_URL="https://your-school.vercel.app" npx cap sync ios
npm run mobile:ios
```
