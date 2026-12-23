import Link from "next/link";
import {
  Bell,
  Bus,
  CheckCircle2,
  NotebookPen,
  Award,
  Wallet,
  ArrowUpRight,
  Heart,
} from "lucide-react";
import { requireAuth } from "@/lib/security/auth-guard";
import { ChildSwitcher, type LinkedChild } from "@/components/modules/child-switcher";
import { markAllNotificationsReadAction } from "./actions";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function ParentDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { supabase, auth } = await requireAuth(["parent"]);
  const sp = await searchParams;

  // RLS on students & enrollments scopes strictly to this parent's linked children
  const { data: linkedStudents } = await supabase
    .from("students")
    .select("id, first_name, last_name, admission_no")
    .is("deleted_at", null)
    .order("admission_no");

  const studentIds = (linkedStudents ?? []).map((s) => s.id);
  const { data: enrollments } =
    studentIds.length > 0
      ? await supabase
          .from("enrollments")
          .select("student_id, section_id, sections(name, classes(name))")
          .in("student_id", studentIds)
          .eq("status", "active")
          .is("deleted_at", null)
      : { data: [] };

  const enrMap = new Map((enrollments ?? []).map((e) => [e.student_id, e]));
  const childrenList: LinkedChild[] = (linkedStudents ?? []).map((s) => {
    const enr = enrMap.get(s.id);
    const sec = enr?.sections as { name?: string; classes?: { name?: string } } | null;
    return {
      id: s.id,
      name: `${s.first_name} ${s.last_name}`.trim(),
      admissionNo: s.admission_no,
      classSection: enr ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned",
    };
  });

  const activeChild = childrenList.find((c) => c.id === sp.child) || childrenList[0];
  if (!activeChild) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-[var(--text-muted)]">
          No linked children found on your guardian profile yet. Contact the school office.
        </CardContent>
      </Card>
    );
  }

  const activeSectionId = enrMap.get(activeChild.id)?.section_id;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [
    { data: attendance },
    { data: marks },
    { data: invoices },
    { data: homework },
    { data: remarks },
    { data: transport },
    { data: notifications },
    { data: notices },
  ] = await Promise.all([
    supabase
      .from("attendance")
      .select("attendance_date, status")
      .eq("student_id", activeChild.id)
      .is("period_id", null)
      .is("deleted_at", null)
      .order("attendance_date", { ascending: false })
      .limit(30),
    supabase
      .from("marks")
      .select("marks_obtained, is_absent, grade_letter, exam_subjects(max_marks, exams(name), subjects(name))")
      .eq("student_id", activeChild.id)
      .is("deleted_at", null),
    supabase
      .from("invoices")
      .select("id, title, due_date, total_paise, paid_paise, status")
      .eq("student_id", activeChild.id)
      .in("status", ["pending", "partial", "overdue"])
      .is("deleted_at", null),
    activeSectionId
      ? supabase
          .from("assignments")
          .select("id, title, due_at, subjects(name)")
          .eq("section_id", activeSectionId)
          .eq("status", "published")
          .is("deleted_at", null)
          .order("due_at")
          .limit(4)
      : Promise.resolve({ data: [] }),
    supabase
      .from("student_remarks")
      .select("id, category, is_positive, remark")
      .eq("student_id", activeChild.id)
      .eq("visible_to_parent", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(3),
    supabase
      .from("transport_assignments")
      .select("transport_routes(route_code, name, status_note), transport_stops(stop_name, morning_eta, afternoon_eta)")
      .eq("student_id", activeChild.id)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id, title, body, category, read_at, created_at")
      .eq("recipient_profile_id", auth.profileId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("notices")
      .select("id, title, category, published_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("published_at", { ascending: false })
      .limit(3),
  ]);

  const todayAtt = (attendance ?? []).find((a) => a.attendance_date === todayIso);
  const attTotal = (attendance ?? []).length;
  const attPresent = (attendance ?? []).filter((a) => a.status === "present" || a.status === "late").length;
  const attPct = attTotal > 0 ? Math.round((attPresent / attTotal) * 100) : 100;

  const avgMarksPct =
    marks && marks.length > 0
      ? Math.round(
          marks.reduce((acc, m) => {
            const max = Number((m.exam_subjects as { max_marks?: number } | null)?.max_marks ?? 100);
            const obt = Number(m.marks_obtained ?? 0);
            return acc + (max > 0 ? (obt / max) * 100 : 0);
          }, 0) / marks.length
        )
      : 0;

  const totalDuePaise = (invoices ?? []).reduce(
    (acc, inv) => acc + Math.max(0, Number(inv.total_paise) - Number(inv.paid_paise)),
    0
  );

  const route = transport?.transport_routes as { route_code?: string; name?: string; status_note?: string } | null;
  const stop = transport?.transport_stops as { stop_name?: string; morning_eta?: string; afternoon_eta?: string } | null;
  const unreadCount = (notifications ?? []).filter((n) => !n.read_at).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${activeChild.name}`}
        description={`Class ${activeChild.classSection} • Admission #${activeChild.admissionNo}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ChildSwitcher childrenList={childrenList} selectedChildId={activeChild.id} />
            <Link
              href={`/parent/fees?child=${activeChild.id}`}
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_0_16px_var(--accent-glow)] hover:brightness-110 transition-all"
            >
              <Wallet className="h-3.5 w-3.5" aria-hidden="true" /> Fees & Receipts
            </Link>
            <Link
              href={`/parent/connect?child=${activeChild.id}`}
              prefetch={true}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs font-semibold hover:border-[var(--accent-primary)] transition-colors"
            >
              PTM, Leave & Consents
            </Link>
          </div>
        }
      />

      {/* Per-Child KPI Bento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader>
            <CardDescription>Today&apos;s Status</CardDescription>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold capitalize">{todayAtt?.status ?? "Not marked yet"}</p>
            <p className="text-xs text-[var(--text-muted)] font-mono-num">
              30-day attendance: {attPct}%
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Published Marks Avg</CardDescription>
            <Award className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-mono-num">{avgMarksPct}%</p>
            <p className="text-xs text-[var(--text-muted)]">{marks?.length ?? 0} published paper(s)</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Pending Fees</CardDescription>
            <Wallet className="h-4 w-4 text-amber-400" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold font-mono-num">{formatCurrencyPaise(totalDuePaise)}</p>
            <Link
              href={`/parent/fees?child=${activeChild.id}`}
              className="text-xs text-[var(--accent-primary)] hover:underline"
            >
              {totalDuePaise > 0 ? "Pay online (Test Mode) →" : "All dues cleared ✓"}
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardDescription>Bus Tracking-Lite</CardDescription>
            <Bus className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent>
            {route ? (
              <>
                <p className="text-base font-bold">
                  {route.route_code} • {stop?.stop_name}
                </p>
                <p className="text-xs text-[var(--text-muted)] font-mono-num">
                  {route.status_note} • AM {stop?.morning_eta?.slice(0, 5)} / PM {stop?.afternoon_eta?.slice(0, 5)}
                </p>
              </>
            ) : (
              <p className="text-xs text-[var(--text-muted)]">Self transport / not assigned</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Alerts + Homework + Teacher Remarks */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-400" /> Alerts Center
              </CardTitle>
              <CardDescription>{unreadCount} unread notification(s)</CardDescription>
            </div>
            {unreadCount > 0 && (
              <form action={async () => { "use server"; await markAllNotificationsReadAction(); }}>
                <Button type="submit" size="sm" variant="ghost">
                  Mark read
                </Button>
              </form>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {!notifications || notifications.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-4">No alerts yet.</p>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-3 text-xs space-y-1 ${
                    n.read_at
                      ? "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40"
                      : "border-[var(--accent-primary)]/40 bg-[var(--accent-glow)]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{n.title}</span>
                    <Badge variant="neutral">{n.category}</Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">{n.body}</p>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-emerald-400" /> Homework & Notices
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(homework ?? []).map((hw) => (
              <div
                key={hw.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
              >
                <p className="font-semibold">{hw.title}</p>
                <p className="text-[var(--text-muted)]">
                  {(hw.subjects as { name?: string } | null)?.name} • Due {formatShortDate(hw.due_at)}
                </p>
              </div>
            ))}
            {(notices ?? []).map((nt) => (
              <div
                key={nt.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs"
              >
                <span className="font-medium truncate">{nt.title}</span>
                <Badge variant="default">{nt.category}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-1">
          <CardHeader>
            <div>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-400" /> Marks & Teacher Remarks
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {(marks ?? []).slice(0, 3).map((m, idx) => {
              const es = m.exam_subjects as { max_marks?: number; subjects?: { name?: string } } | null;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2"
                >
                  <span className="font-medium">{es?.subjects?.name}</span>
                  <span className="font-mono-num">
                    {m.is_absent ? "Absent" : `${m.marks_obtained}/${es?.max_marks}`} ({m.grade_letter})
                  </span>
                </div>
              );
            })}
            {(remarks ?? []).map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5"
              >
                <Badge variant="success">{r.category}</Badge>
                <p className="mt-1 text-[var(--text-primary)]">{r.remark}</p>
              </div>
            ))}
            <Link
              href={`/parent/connect?child=${activeChild.id}`}
              className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline pt-1"
            >
              Book PTM or message teacher <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
