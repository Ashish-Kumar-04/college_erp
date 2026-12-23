import Link from "next/link";
import {
  Clock,
  CheckSquare,
  NotebookPen,
  FileSpreadsheet,
  BookOpen,
  ArrowUpRight,
  CalendarDays,
} from "lucide-react";
import { requireAuth } from "@/lib/security/auth-guard";
import { reviewStudentLeaveAction } from "./actions";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function TeacherTodayPage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const dayOfWeek = jsDay === 0 ? 7 : jsDay;

  const [
    { data: assignments },
    { data: todayPeriods },
    { count: ungradedCount },
    { data: pendingLeaves },
    { count: markedTodayCount },
  ] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("id, section_id, is_class_teacher, sections(name, room_code, classes(name)), subjects(name, code)")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    supabase
      .from("periods")
      .select("id, period_no, start_time, end_time, room_code, sections(name, classes(name)), subjects(name, code)")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .eq("day_of_week", dayOfWeek)
      .is("deleted_at", null)
      .order("period_no"),
    supabase
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("school_id", auth.schoolId)
      .eq("status", "submitted")
      .is("deleted_at", null),
    supabase
      .from("leave_requests")
      .select("id, student_id, start_date, end_date, reason, students(first_name, last_name)")
      .eq("school_id", auth.schoolId)
      .not("student_id", "is", null)
      .eq("status", "pending")
      .is("deleted_at", null)
      .limit(5),
    supabase
      .from("attendance")
      .select("id", { count: "exact", head: true })
      .eq("school_id", auth.schoolId)
      .eq("attendance_date", todayIso)
      .is("deleted_at", null),
  ]);

  const uniqueSections = Array.from(
    new Map(
      (assignments ?? []).map((a) => {
        const sec = a.sections as { name?: string; room_code?: string; classes?: { name?: string } } | null;
        return [
          a.section_id,
          {
            id: a.section_id,
            label: `${sec?.classes?.name ?? "Class"} - ${sec?.name ?? ""}`,
            room: sec?.room_code,
            isClassTeacher: a.is_class_teacher,
          },
        ];
      })
    ).values()
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Today's Teaching Hub"
        description={`Schedule for ${todayIso} • ${uniqueSections.length} assigned section(s)`}
        icon={<CalendarDays className="h-5 w-5" aria-hidden="true" />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/teacher/attendance"
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_16px_var(--accent-glow)] hover:brightness-110 transition-all"
            >
              <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" /> 10s Roll Call
            </Link>
            <Link
              href="/teacher/marks"
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent-primary)] transition-colors"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" /> Marks Grid
            </Link>
          </div>
        }
      />

      {/* Top Quick Bento Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardDescription>My Classes</CardDescription>
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{uniqueSections.length}</p>
            <p className="text-xs text-[var(--text-muted)]">Assigned active sections</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Today&apos;s Periods</CardDescription>
            <Clock className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{todayPeriods?.length ?? 0}</p>
            <p className="text-xs text-[var(--text-muted)]">Scheduled for today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Submissions to Grade</CardDescription>
            <NotebookPen className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{ungradedCount ?? 0}</p>
            <Link href="/teacher/homework" className="text-xs text-[var(--accent-primary)] hover:underline">
              Review queue →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Attendance Marked Today</CardDescription>
            <CheckSquare className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold font-mono-num">{markedTodayCount ?? 0}</p>
            <Link href="/teacher/attendance" className="text-xs text-[var(--accent-primary)] hover:underline">
              10-second mark →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Main Bento Grid: Today Schedule + Quick Actions + Leave Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Today&apos;s Teaching Schedule</CardTitle>
              <CardDescription>Your periods for today ({todayIso})</CardDescription>
            </div>
            <CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent>
            {!todayPeriods || todayPeriods.length === 0 ? (
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 text-center space-y-2">
                <p className="text-sm font-medium">No scheduled periods for today</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Assigned classes ({uniqueSections.map((s) => s.label).join(", ") || "None"}) are still accessible in Attendance, Homework & Marks.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {todayPeriods.map((p, idx) => {
                  const sec = p.sections as { name?: string; classes?: { name?: string } } | null;
                  const sub = p.subjects as { name?: string; code?: string } | null;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <Badge variant={idx === 0 ? "default" : "neutral"}>P{p.period_no}</Badge>
                        <div>
                          <p className="text-sm font-semibold">
                            {sec?.classes?.name} {sec?.name} • {sub?.name}
                          </p>
                          <p className="text-xs text-[var(--text-muted)] font-mono-num">
                            {p.start_time.slice(0, 5)} – {p.end_time.slice(0, 5)} • {p.room_code || "Classroom"}
                          </p>
                        </div>
                      </div>
                      <Link
                        href="/teacher/attendance"
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-glow)] border border-[var(--accent-primary)]/30 px-3 py-1.5 text-xs font-medium text-[var(--accent-primary)]"
                      >
                        Take Attendance <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link
                href="/teacher/attendance"
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm hover:border-[var(--accent-primary)]"
              >
                <span className="flex items-center gap-2">
                  <CheckSquare className="h-4 w-4 text-emerald-400" /> 10s Offline Attendance
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
              </Link>
              <Link
                href="/teacher/homework"
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm hover:border-[var(--accent-primary)]"
              >
                <span className="flex items-center gap-2">
                  <NotebookPen className="h-4 w-4 text-amber-400" /> Assign & Grade Homework
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
              </Link>
              <Link
                href="/teacher/marks"
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm hover:border-[var(--accent-primary)]"
              >
                <span className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-cyan-400" /> Keyboard Marks Grid
                </span>
                <ArrowUpRight className="h-4 w-4 text-[var(--text-muted)]" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Student Leave Requests</CardTitle>
                <CardDescription>Homeroom approvals</CardDescription>
              </div>
              <Badge variant={pendingLeaves?.length ? "warning" : "neutral"}>
                {pendingLeaves?.length ?? 0}
              </Badge>
            </CardHeader>
            <CardContent>
              {!pendingLeaves || pendingLeaves.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-2">No pending student leaves.</p>
              ) : (
                <div className="space-y-2.5">
                  {pendingLeaves.map((lv) => {
                    const stu = lv.students as { first_name?: string; last_name?: string } | null;
                    return (
                      <div
                        key={lv.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2 text-xs"
                      >
                        <p className="font-semibold">
                          {stu?.first_name} {stu?.last_name} ({lv.start_date} → {lv.end_date})
                        </p>
                        <p className="text-[var(--text-secondary)]">{lv.reason}</p>
                        <div className="flex gap-2">
                          <form
                            action={async () => {
                              "use server";
                              await reviewStudentLeaveAction(lv.id, "approved");
                            }}
                          >
                            <Button type="submit" size="sm">
                              Approve
                            </Button>
                          </form>
                          <form
                            action={async () => {
                              "use server";
                              await reviewStudentLeaveAction(lv.id, "rejected");
                            }}
                          >
                            <Button type="submit" size="sm" variant="destructive">
                              Reject
                            </Button>
                          </form>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
