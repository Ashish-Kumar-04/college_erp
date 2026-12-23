import Link from "next/link";
import {
  ShieldCheck,
  Sparkles,
  GraduationCap,
  ArrowRight,
  Lock,
  Smartphone,
  Users,
  BookOpen,
  Wallet,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col relative overflow-hidden">
      {/* Subtle Ambient Accent Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full bg-[var(--accent-glow)] blur-3xl opacity-55"
      />

      <header className="relative z-10 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-md">
        <div className="px-6 py-4 flex items-center justify-between max-w-6xl w-full mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--accent-primary)] flex items-center justify-center text-white font-bold shadow-[0_0_20px_var(--accent-glow)]">
              S
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight block leading-none">SchoolOS</span>
              <span className="text-[11px] text-[var(--text-muted)]">K-12 Campus Platform</span>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href="/admission"
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-3.5 py-2 rounded-xl hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Admissions
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white shadow-[0_0_20px_var(--accent-glow)] hover:brightness-110 transition-all"
            >
              Sign in <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 py-12 md:py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/35 bg-[var(--accent-glow)] px-3.5 py-1 text-xs font-medium text-[var(--accent-primary)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Zero-Leak Security • Free-Tier Engineered
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
              One campus OS. <br />
              <span className="text-[var(--accent-primary)]">Four tailored portals.</span>
            </h1>
            <p className="text-base md:text-lg text-[var(--text-secondary)] max-w-xl leading-relaxed">
              Modern K-12 operations built with forced Postgres RLS isolation, TOTP MFA for faculty,
              10-second offline attendance, and a fast Gen Z bento workspace for students.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_var(--accent-glow)] hover:brightness-110 transition-all"
              >
                Open Campus Portal <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/admission"
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-3 text-sm font-semibold hover:bg-[var(--bg-elevated)] transition-colors"
              >
                Apply for Admission
              </Link>
            </div>
          </div>

          {/* Interactive Role Overview Grid */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="bento-card p-4 space-y-2">
              <div className="h-9 w-9 rounded-xl bg-[var(--accent-glow)] flex items-center justify-center text-[var(--accent-primary)]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="font-semibold text-sm">Admin Command</p>
              <p className="text-xs text-[var(--text-secondary)]">Admissions, clash-free timetable, fees & audit logs.</p>
            </div>
            <div className="bento-card p-4 space-y-2">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="font-semibold text-sm">Teacher Flow</p>
              <p className="text-xs text-[var(--text-secondary)]">10-sec offline roll call, marks grid & homework.</p>
            </div>
            <div className="bento-card p-4 space-y-2">
              <div className="h-9 w-9 rounded-xl bg-amber-500/15 flex items-center justify-center text-amber-400">
                <Smartphone className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="font-semibold text-sm">Student Space</p>
              <p className="text-xs text-[var(--text-secondary)]">Streaks, QR ID card, study vault & mood check-ins.</p>
            </div>
            <div className="bento-card p-4 space-y-2">
              <div className="h-9 w-9 rounded-xl bg-cyan-500/15 flex items-center justify-center text-cyan-400">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="font-semibold text-sm">Parent Connect</p>
              <p className="text-xs text-[var(--text-secondary)]">Child switcher, fee receipts, PTM & consents.</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bento-card p-6 space-y-2">
            <ShieldCheck className="h-6 w-6 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="font-semibold text-base">Zero Data Leak RLS</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              58 tables with forced Postgres RLS, AES-256-GCM PII encryption, private signed storage, and hash-chained audit logs.
            </p>
          </div>
          <div className="bento-card p-6 space-y-2">
            <Smartphone className="h-6 w-6 text-emerald-400" aria-hidden="true" />
            <h2 className="font-semibold text-base">Installable PWA</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              OLED dark default, offline schedule & roll-call queue via IndexedDB, plus Web Push alerts with zero cross-user PII caching.
            </p>
          </div>
          <div className="bento-card p-6 space-y-2">
            <Lock className="h-6 w-6 text-amber-400" aria-hidden="true" />
            <h2 className="font-semibold text-base">DPDP & COPPA Ready</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Verifiable parental consent records, zero ad trackers on student routes, and full personal data export controls.
            </p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-[var(--border-subtle)] px-6 py-6 max-w-6xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <GraduationCap className="h-4 w-4" aria-hidden="true" /> Sunrise Valley Public School (Demo)
        </span>
        <div className="flex gap-4">
          <Link href="/privacy" className="hover:text-[var(--text-primary)]">
            Privacy & Data Retention
          </Link>
          <Link href="/terms" className="hover:text-[var(--text-primary)]">
            Terms of Use
          </Link>
        </div>
      </footer>
    </div>
  );
}
