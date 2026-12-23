import Link from "next/link";
import {
  Users,
  GraduationCap,
  CheckCircle2,
  Wallet,
  Clock,
  ShieldAlert,
  ArrowUpRight,
  CalendarClock,
  BookOpen,
  HeartHandshake,
  LayoutGrid,
} from "lucide-react";
import { requireAuth } from "@/lib/security/auth-guard";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DashboardSummary {
  total_students: number;
  total_staff: number;
  present_today: number;
  marked_today: number;
  attendance_pct_today: number;
  fees_collected_paise: number;
  fees_pending_paise: number;
}

const QUICK_LAUNCH = [
  { label: "Students", desc: "Directory, CSV & QR IDs", href: "/admin/students", icon: GraduationCap },
  { label: "Timetable", desc: "Clash-free periods", href: "/admin/timetable", icon: CalendarClock },
  { label: "Fees & Dues", desc: "Invoices & receipts", href: "/admin/fees", icon: Wallet },
  { label: "Operations", desc: "Exams, Library, Bus", href: "/admin/operations", icon: BookOpen },
  { label: "Admissions", desc: "Review applicants", href: "/admin/admissions", icon: Users },
  { label: "Wellbeing", desc: "Counsellor desk", href: "/admin/wellbeing", icon: HeartHandshake },
];

export default async function AdminOverviewPage() {
  const { supabase, auth } = await requireAuth([
    "super_admin",
    "admin",
    "accountant",
    "librarian",
    "transport_manager",
    "counsellor",
  ]);

  const [{ data: summaryRaw }, { count: pendingAdmissions }, { count: pendingLeaves }, { data: audits }] =
    await Promise.all([
      supabase.rpc("get_admin_dashboard_summary", { p_school_id: auth.schoolId }),
      supabase
        .from("admissions")
        .select("id", { count: "exact", head: true })
        .eq("school_id", auth.schoolId)
        .in("status", ["submitted", "under_review"])
        .is("deleted_at", null),
      supabase
        .from("leave_requests")
        .select("id", { count: "exact", head: true })
        .eq("school_id", auth.schoolId)
        .eq("status", "pending")
        .is("deleted_at", null),
      supabase
        .from("audit_logs")
        .select("id, action, table_name, actor_role, created_at")
        .eq("school_id", auth.schoolId)
        .order("created_at", { ascending: false })
        .limit(6),
    ]);

  const summary = (summaryRaw as unknown as DashboardSummary | null) ?? {
    total_students: 0,
    total_staff: 0,
    present_today: 0,
    marked_today: 0,
    attendance_pct_today: 0,
    fees_collected_paise: 0,
    fees_pending_paise: 0,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Pulse"
        description="Real-time attendance, fee collection, approval queues, and audit integrity across your school."
        icon={<LayoutGrid className="h-5 w-5" aria-hidden="true" />}
        badge={<Badge variant="default">AY 2026-27</Badge>}
      />

      {/* Bento KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardDescription>Active Students</CardDescription>
            <div className="h-8 w-8 rounded-xl bg-[var(--accent-glow)] flex items-center justify-center text-[var(--accent-primary)]">
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{summary.total_students}</p>
            <p className="text-xs text-[var(--text-muted)]">Verified active enrollments</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Today&apos;s Attendance</CardDescription>
            <div className="h-8 w-8 rounded-xl bg-emerald-500/15 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{summary.attendance_pct_today}%</p>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${Math.min(100, summary.attendance_pct_today)}%` }}
              />
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              {summary.present_today} present of {summary.marked_today} marked
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Fees Collected</CardDescription>
            <div className="h-8 w-8 rounded-xl bg-cyan-500/15 flex items-center justify-center text-cyan-400">
              <Wallet className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">
              {formatCurrencyPaise(summary.fees_collected_paise)}
            </p>
            <p className="text-xs text-amber-400 font-mono-num">
              Pending dues: {formatCurrencyPaise(summary.fees_pending_paise)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Active Staff</CardDescription>
            <div className="h-8 w-8 rounded-xl bg-rose-500/15 flex items-center justify-center text-rose-400">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{summary.total_staff}</p>
            <p className="text-xs text-[var(--text-muted)]">Faculty, Ops & Counsellors</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Launch Strip */}
      <section aria-label="Quick module shortcuts" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {QUICK_LAUNCH.map((tile) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.href}
              href={tile.href}
              prefetch={true}
              className="bento-card p-3.5 flex flex-col justify-between gap-2 hover:border-[var(--accent-primary)]/60 group"
            >
              <div className="flex items-center justify-between">
                <Icon className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <ArrowUpRight className="h-3.5 w-3.5 text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">{tile.label}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{tile.desc}</p>
              </div>
            </Link>
          );
        })}
      </section>

      {/* Action Queues + Tamper-Evident Audit Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle>Attention Needed</CardTitle>
              <CardDescription>Pending workflows awaiting review</CardDescription>
            </div>
            <Clock className="h-4 w-4 text-amber-400" aria-hidden="true" />
          </CardHeader>
          <CardContent className="space-y-2.5">
            <Link
              href="/admin/admissions"
              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 hover:border-[var(--accent-primary)] transition-colors"
            >
              <div>
                <p className="text-sm font-medium">Admission Applications</p>
                <p className="text-xs text-[var(--text-muted)]">Review & enroll new students</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={pendingAdmissions ? "warning" : "neutral"}>
                  {pendingAdmissions ?? 0}
                </Badge>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              </div>
            </Link>

            <Link
              href="/admin/staff"
              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 hover:border-[var(--accent-primary)] transition-colors"
            >
              <div>
                <p className="text-sm font-medium">Leave Requests</p>
                <p className="text-xs text-[var(--text-muted)]">Approve or decline leave</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={pendingLeaves ? "warning" : "neutral"}>{pendingLeaves ?? 0}</Badge>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              </div>
            </Link>

            <Link
              href="/admin/timetable"
              className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 hover:border-[var(--accent-primary)] transition-colors"
            >
              <div>
                <p className="text-sm font-medium">Timetable Builder</p>
                <p className="text-xs text-[var(--text-muted)]">Clash-protected scheduling</p>
              </div>
              <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
            </Link>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Tamper-Evident Audit Trail</CardTitle>
              <CardDescription>Immutable SHA-256 hash-chained activity stream</CardDescription>
            </div>
            <ShieldAlert className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
          </CardHeader>
          <CardContent>
            {!audits || audits.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">No audit events yet.</p>
            ) : (
              <div className="space-y-2">
                {audits.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Badge variant="neutral">{log.action}</Badge>
                      <span className="font-mono-num text-[var(--text-primary)] truncate">{log.table_name}</span>
                      <span className="text-[var(--text-muted)] truncate">by {log.actor_role || "system"}</span>
                    </div>
                    <span className="text-[var(--text-muted)] font-mono-num shrink-0">
                      {formatShortDate(log.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
