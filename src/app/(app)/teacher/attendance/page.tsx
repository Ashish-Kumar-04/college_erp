import { requireAuth } from "@/lib/security/auth-guard";
import { AttendanceClient } from "./attendance-client";

export default async function TeacherAttendancePage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const today = new Date().toISOString().slice(0, 10);

  const [{ data: assignments }, { data: periods }] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("section_id, sections(id, name, classes(name))")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    supabase
      .from("periods")
      .select("id, section_id, period_no, subjects(name)")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
  ]);

  const sections = Array.from(
    new Map(
      (assignments ?? []).map((a) => {
        const sec = a.sections as { id?: string; name?: string; classes?: { name?: string } } | null;
        return [
          a.section_id,
          { id: a.section_id, label: `${sec?.classes?.name ?? "Class"} - ${sec?.name ?? ""}` },
        ];
      })
    ).values()
  );

  const sectionIds = sections.map((s) => s.id);
  const [{ data: enrollments }, { data: existingAttendance }] =
    sectionIds.length > 0
      ? await Promise.all([
          supabase
            .from("enrollments")
            .select("section_id, roll_no, student_id, students(id, first_name, last_name, admission_no)")
            .in("section_id", sectionIds)
            .eq("status", "active")
            .is("deleted_at", null)
            .order("roll_no"),
          supabase
            .from("attendance")
            .select("student_id, section_id, period_id, status")
            .in("section_id", sectionIds)
            .eq("attendance_date", today)
            .is("deleted_at", null),
        ])
      : [{ data: [] }, { data: [] }];

  const roster = (enrollments ?? []).map((e) => {
    const stu = e.students as {
      id?: string;
      first_name?: string;
      last_name?: string;
      admission_no?: string;
    } | null;
    return {
      student_id: e.student_id,
      section_id: e.section_id,
      roll_no: e.roll_no,
      name: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
      admission_no: stu?.admission_no ?? "",
    };
  });

  const periodOptions = (periods ?? []).map((p) => {
    const sub = p.subjects as { name?: string } | null;
    return {
      id: p.id,
      section_id: p.section_id,
      label: `Period ${p.period_no} (${sub?.name ?? "Class"})`,
    };
  });

  return (
    <AttendanceClient
      today={today}
      sections={sections}
      periods={periodOptions}
      roster={roster}
      initialAttendance={existingAttendance ?? []}
    />
  );
}
