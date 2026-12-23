# SchoolOS — Free-Tier Verification & Capacity Engineering

> Verified against current vendor documentation and public pricing tiers before architecture lock.

## 1. Verified Free-Tier Limits Matrix

| Layer | Provider | Free Tier Plan | Verified Hard Limits | Critical Constraints / Gotchas |
| :--- | :--- | :--- | :--- | :--- |
| **Database, Auth, Storage, Realtime, Edge** | **Supabase** | Free Plan | • **500 MB** Postgres DB size<br>• **1 GB** File Storage<br>• **5 GB/mo** Cached & DB Egress<br>• **50,000 MAU** (Auth)<br>• **500,000** Edge Function invocations/mo<br>• **200** concurrent Realtime connections<br>• **2** active projects per org<br>• Nano compute (~500 MB RAM) | **Auto-pauses after 7 days of inactivity.** Requires manual restore from dashboard if paused. Hard storage/DB caps stop writes/uploads or throttle egress. |
| **Frontend & Edge Hosting** | **Vercel** | Hobby Plan | • **100 GB/mo** Fast Data Transfer<br>• **10 GB/mo** Fast Origin Transfer<br>• **1,000,000/mo** CDN Requests<br>• **1,000,000/mo** Function Invocations<br>• **4 CPU-hours/mo** Active CPU, **360 GB-hrs** provisioned memory<br>• **300s** max timeout, **250 MB** bundle | **Non-commercial / personal use only** per Vercel Hobby ToS (commercial schools must upgrade to Pro or self-host Docker/Cloudflare later). Hard cap pauses project until next cycle. |
| **Analytics** | **Vercel Web Analytics** *(or PostHog)* | Hobby *(or PostHog Free)* | • **Vercel:** **50,000 events/mo**, 1-mo retention<br>• **PostHog:** **1,000,000 events/mo**, 5,000 session replays, 1-yr retention, 1M feature flags | **Privacy Rule (Section 7D):** Zero third-party trackers on `/student/*` routes! Use Vercel Analytics / privacy-safe first-party telemetry **only** on non-student operational metrics or self-hosted DB aggregates. |
| **Rate Limiting & Cache** | **Upstash Redis** | Free Plan | • **500,000 commands/mo**<br>• **250 MB** storage<br>• **10 GB/mo** bandwidth<br>• **10,000 ops/sec**, **1** database | Sliding-window limiters take 3–5 Redis commands/check (~100k–165k checks/mo). Use fixed-window (`INCR` + `EXPIRE` via Lua = 1–2 commands) where possible. |
| **Bot Protection** | **Cloudflare Turnstile** | Free Plan | • **Unlimited** challenge verifications<br>• **20** widgets per account<br>• Standard Managed / Invisible / Non-Interactive modes | Requires server-side `siteverify` check on every protected public POST (admission form, contact, forgot-password). |
| **Transactional Email** | **Resend** *(Primary)* / **Brevo** *(Bulk fallback)* | Free Tier | • **Resend:** **100 emails/day**, **3,000/mo**, 3 verified domains, 30-day logs<br>• **Brevo:** **300 emails/day** (~9,000/mo), 100k contacts, includes Brevo footer | Resend's 100/day cap is tight for school-wide blasts. Reserve email for auth/MFA, fee receipts, urgent alerts, and opt-in **weekly digests**; use Web Push + In-App Realtime for daily notices. |
| **Push Notifications** | **Web Push (VAPID)** | Open Standard (`web-push`) | • **Unlimited** (routed via browser vendor push services: FCM/Mozilla/APNs Web Push at $0) | Requires HTTPS (localhost exempt), explicit user permission prompt, and handling `410 Gone` expired subscriptions in DB cleanup job. |
| **Error Monitoring** | **Sentry** | Developer Plan | • **5,000 errors/mo**<br>• **5,000,000 spans/mo**<br>• **50 session replays/mo**<br>• **5 GB** logs, **1 GB** attachments<br>• **1** Cron monitor + **1** Uptime monitor | **No overages:** events drop once hit. **Privacy:** scrub all PII (names, emails, phones, student IDs) in `beforeSend` and disable replays on student/wellbeing routes. |
| **Payment Gateway** | **Razorpay / Stripe** | Test Mode | • **₹0 / $0** in Test Mode<br>• No setup fee, no AMC/monthly fee | Live mode incurs per-transaction gateway fees (~2% + GST India / ~2.9%+$0.30 US). Architecture isolates gateway behind an adapter + idempotency keys + HMAC webhook verification. |
| **CI/CD & Security Scans** | **GitHub Actions** | Free Plan | • **Public repo:** Unlimited standard runners<br>• **Private repo:** **$12/mo** credit (~2,000 Linux mins), **500 MB** artifacts, **10 GB** cache | Jobs round up to nearest minute. Combine lint + typecheck + unit tests efficiently and cache `node_modules` / Playwright browsers. |
| **Optional AI** *(Flagged Off by Default)* | **Google Gemini API** | Free Tier | • Rate-limited free RPM/TPM on Gemini Flash models | Strict **Zero-PII** rule: strip names/IDs/school details before prompt; disabled unless `NEXT_PUBLIC_ENABLE_AI=true` + server `ENABLE_AI_FEATURES=true`. |

---

## 2. Workarounds & Capacity Engineering for Free-Tier Sustainability

1. **Preventing Supabase 7-Day Inactivity Pause:**
   - **Workaround:** Scheduled GitHub Actions workflow (`.github/workflows/keep-alive.yml`) running every 3 days (`0 4 */3 * *`) + Vercel Cron hitting `GET /api/health/db` (authenticated via `CRON_SECRET`) which executes a lightweight `SELECT 1` and logs heartbeat metrics.
2. **Staying Under 500 MB Postgres DB Size:**
   - **No binary blobs in Postgres:** Store all PDFs, avatars, homework scans, and docs in Supabase Storage (`files` metadata table only).
   - **Audit Log & Notification Retention:** Automated pg_cron / Edge Function monthly archival: export `audit_logs` older than 180 days (or non-critical read logs older than 90 days) as compressed JSONL/CSV to cold storage/download archive, then purge expired `notifications` (>60 days read) and soft-deleted rows past grace period (30 days, excluding legally required financial/audit records).
   - **Compact JSONB & Indexed Enums:** Use Postgres `ENUM`s and `smallint`/`date` types rather than verbose text columns.
3. **Staying Under 1 GB Supabase Storage & 5 GB Egress:**
   - **Client-Side Image Compression:** Before upload, compress homework photos, admission docs, and avatars in-browser using `<canvas>` / `browser-image-compression` to **WebP (max 1280px, quality 0.78, target < 150 KB)**.
   - **Upload Caps:** Strict server + bucket MIME and size enforcement (`2 MB` images, `5 MB` PDFs).
   - **On-Demand PDF Generation:** Generate Report Cards, Fee Receipts, and ID Cards **on-the-fly** server-side (`@react-pdf/renderer` / `pdf-lib`) or cache temporarily in browser IndexedDB instead of storing thousands of static PDFs in Supabase Storage.
   - **Short-Lived Signed URLs:** Private buckets only; 60–300s signed URLs with `Cache-Control` headers on immutable assets where safe.
4. **Staying Under 100 Emails/Day (Resend) & 500k Redis Commands (Upstash):**
   - **Notification Channel Priority:** In-App Realtime (free) -> Web Push VAPID (free) -> Email (only for auth/OTP, payment receipts, urgent absent alerts if push fails, and batched weekly parent digest).
   - **Email Provider Abstraction:** `lib/email/provider.ts` supports `resend` (clean transactional) and `brevo` (300/day bulk digests) switchable via env var.
   - **Upstash Fixed-Window Limiter:** Use Upstash `@upstash/ratelimit` with `fixedWindow` (2 commands/check = up to **250,000 protected requests/month** free) and apply rate limiting specifically on auth, OTP, uploads, search, messaging, and public admission routes—not static page loads.
5. **Staying Under Sentry 5,000 Errors/Mo & Vercel Bandwidth:**
   - **Sentry `tracesSampleRate: 0.1`**, `replaysSessionSampleRate: 0`, `replaysOnErrorSampleRate: 0` on student routes, ignore benign `AbortError` / `ResizeObserver` / offline network drops.
   - **Next.js Bundle & Cache Discipline:** Server Components by default, dynamic imports for heavy charts/PDF/editor chunks, aggressive `stale-while-revalidate` via Serwist PWA for timetable/syllabus/static icons so repeat mobile visits consume minimal Vercel Fast Data Transfer.

---

## 3. Sensible Defaults & Assumptions Stated

1. **Single-Tenant Default with Multi-Tenant Schema:** Every table includes `school_id uuid NOT NULL`, seeded with 1 demo school (`Sunrise Valley Public School`), ready for v2 multi-school SaaS.
2. **Primary Currency & Locale:** Default `INR (₹)` + English (`en`) & Hindi (`hi`) i18n dictionary support, configurable per school in `settings` (`USD`/`INR`, timezone `Asia/Kolkata`, grading scale).
3. **Payment Gateway Default:** Adapter pattern supporting **Razorpay Test Mode** (default for Indian K-12 fit) and **Stripe Test Mode** (configurable via `PAYMENT_PROVIDER=razorpay|stripe`), plus offline Cash/Cheque/UPI-ref recording by Accountant/Admin.
4. **Vercel Hobby Notice:** Development and pilot staging run on Vercel Hobby ($0). For commercial production deployment by a paying school, either Vercel Pro ($20/mo) or self-hosted Next.js Docker on a free/low-cost VPS is recommended to comply with Vercel's non-commercial Hobby license.
