import { requireAuth } from "@/lib/security/auth-guard";
import { MarksClient } from "./marks-client";

export default async function TeacherMarksPage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const [{ data: teacherAssignments }, { data: examSubjects }, { data: gradeScale }] =
    await Promise.all([
      supabase
        .from("teacher_assignments")
        .select("section_id, subject_id, sections(id, class_id, name, classes(name))")
        .eq("school_id", auth.schoolId)
        .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
        .is("deleted_at", null),
      supabase
        .from("exam_subjects")
        .select("id, class_id, subject_id, max_marks, pass_marks, exam_date, exams(id, name, is_locked, is_published), subjects(name, code)")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null)
        .order("exam_date", { ascending: false }),
      supabase
        .from("grade_scales")
        .select("min_pct, max_pct, grade_letter")
        .eq("school_id", auth.schoolId)
        .eq("is_default", true)
        .is("deleted_at", null),
    ]);

  const sections = Array.from(
    new Map(
      (teacherAssignments ?? []).map((a) => {
        const sec = a.sections as { id?: string; class_id?: string; name?: string; classes?: { name?: string } } | null;
        return [
          a.section_id,
          {
            id: a.section_id,
            class_id: sec?.class_id ?? "",
            label: `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}`,
          },
        ];
      })
    ).values()
  );

  const sectionIds = sections.map((s) => s.id);
  const [{ data: enrollments }, { data: existingMarks }, { data: attendanceRows }] =
    sectionIds.length > 0
      ? await Promise.all([
          supabase
            .from("enrollments")
            .select("section_id, roll_no, student_id, students(first_name, last_name, admission_no)")
            .in("section_id", sectionIds)
            .eq("status", "active")
            .is("deleted_at", null)
            .order("roll_no"),
          supabase
            .from("marks")
            .select("id, exam_subject_id, student_id, section_id, marks_obtained, is_absent, grade_letter, remarks, status")
            .in("section_id", sectionIds)
            .is("deleted_at", null),
          supabase
            .from("attendance")
            .select("student_id, status")
            .in("section_id", sectionIds)
            .is("deleted_at", null),
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

  // Compute attendance percentage per student for teacher-only early-warning insights
  const attStats = new Map<string, { present: number; total: number }>();
  for (const row of attendanceRows ?? []) {
    const curr = attStats.get(row.student_id) ?? { present: 0, total: 0 };
    curr.total += 1;
    if (row.status === "present" || row.status === "late") curr.present += 1;
    attStats.set(row.student_id, curr);
  }

  return (
    <MarksClient
      sections={sections}
      examSubjects={(examSubjects ?? []).map((es) => {
        const ex = es.exams as { name?: string; is_locked?: boolean } | null;
        const sub = es.subjects as { name?: string; code?: string } | null;
        return {
          id: es.id,
          class_id: es.class_id,
          label: `${ex?.name ?? "Exam"} • ${sub?.name ?? "Subject"} (Max ${es.max_marks})`,
          max_marks: Number(es.max_marks),
          pass_marks: Number(es.pass_marks),
          is_locked: Boolean(ex?.is_locked),
        };
      })}
      roster={(enrollments ?? []).map((e) => {
        const stu = e.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
        const st = attStats.get(e.student_id);
        const attPct = st && st.total > 0 ? Math.round((st.present / st.total) * 100) : 100;
        return {
          student_id: e.student_id,
          section_id: e.section_id,
          roll_no: e.roll_no,
          name: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          admission_no: stu?.admission_no ?? "",
          attendance_pct: attPct,
        };
      })}
      existingMarks={(existingMarks ?? []).map((m) => ({
        exam_subject_id: m.exam_subject_id,
        student_id: m.student_id,
        section_id: m.section_id,
        marks_obtained: m.marks_obtained !== null ? Number(m.marks_obtained) : null,
        is_absent: m.is_absent,
        remarks: m.remarks ?? "",
        status: m.status,
      }))}
      gradeScale={(gradeScale ?? []).map((g) => ({
        min_pct: Number(g.min_pct),
        max_pct: Number(g.max_pct),
        grade_letter: g.grade_letter,
      }))}
    />
  );
}
