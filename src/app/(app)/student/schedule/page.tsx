import { requireAuth } from "@/lib/security/auth-guard";
import { ScheduleClient } from "./schedule-client";

export default async function StudentSchedulePage() {
  const { supabase, auth } = await requireAuth(["student"]);

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("section_id, sections(name, classes(name))")
    .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  const since = new Date(Date.now() - 112 * 86400_000).toISOString().slice(0, 10);

  const [{ data: periods }, { data: attendance }] = await Promise.all([
    enrollment?.section_id
      ? supabase
          .from("periods")
          .select("id, day_of_week, period_no, start_time, end_time, room_code, is_break, subjects(name, code), staff(profiles(full_name))")
          .eq("section_id", enrollment.section_id)
          .is("deleted_at", null)
          .order("day_of_week")
          .order("period_no")
      : Promise.resolve({ data: [] }),
    supabase
      .from("attendance")
      .select("attendance_date, status")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .gte("attendance_date", since)
      .is("period_id", null)
      .is("deleted_at", null)
      .order("attendance_date"),
  ]);

  const sec = enrollment?.sections as { name?: string; classes?: { name?: string } } | null;

  return (
    <ScheduleClient
      sectionLabel={enrollment ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned"}
      periods={(periods ?? []).map((p) => ({
        id: p.id,
        day_of_week: p.day_of_week,
        period_no: p.period_no,
        start_time: p.start_time,
        end_time: p.end_time,
        room_code: p.room_code,
        is_break: p.is_break,
        subject: (p.subjects as { name?: string } | null)?.name ?? "Break",
        teacher: (p.staff as { profiles?: { full_name?: string } } | null)?.profiles?.full_name ?? "—",
      }))}
      attendance={attendance ?? []}
    />
  );
}
