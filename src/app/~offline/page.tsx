"use client";

import Link from "next/link";
import { WifiOff, RefreshCw, CalendarClock, CheckSquare } from "lucide-react";

export default function OfflineFallbackPage() {
  return (
    <main className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6">
      <div className="max-w-md w-full bento-card p-6 text-center space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-[var(--accent-glow)] border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-primary)]">
          <WifiOff className="h-7 w-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight">You&apos;re offline right now</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            SchoolOS stays private: live grades, messages, and fee records require an active connection. Your cached
            student timetable and queued teacher attendance drafts stay safely on your device until you reconnect.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 text-left text-xs">
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 space-y-1">
            <CalendarClock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <p className="font-semibold">Student Schedule</p>
            <p className="text-[var(--text-secondary)]">Available offline once loaded in IndexedDB.</p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 space-y-1">
            <CheckSquare className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <p className="font-semibold">Teacher Attendance</p>
            <p className="text-[var(--text-secondary)]">Offline roll-call auto-syncs on reconnect.</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-primary)] text-white px-4 py-2.5 text-sm font-medium min-h-11 hover:opacity-95 transition-opacity"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Try again
          </button>
          <Link
            href="/login"
            className="inline-flex items-center rounded-xl border border-[var(--border-strong)] px-4 py-2.5 text-sm font-medium min-h-11 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
