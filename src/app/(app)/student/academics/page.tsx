import { requireAuth } from "@/lib/security/auth-guard";
import { StudentAcademicsClient } from "./academics-client";

export default async function StudentAcademicsPage() {
  const { supabase, auth } = await requireAuth(["student"]);

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("class_id, section_id")
    .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  const [{ data: marks }, { data: materials }, { data: lessons }, { data: exams }] = await Promise.all([
    supabase
      .from("marks")
      .select("id, marks_obtained, is_absent, grade_letter, exam_subjects(max_marks, exams(name, is_published), subjects(name, code))")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    enrollment?.class_id
      ? supabase
          .from("study_materials")
          .select("id, title, description, material_type, unit_name, external_url, file_id, subjects(name)")
          .eq("class_id", enrollment.class_id)
          .is("deleted_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from("lesson_plans")
      .select("id, unit_title, planned_date, status, class_subjects(subjects(name))")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("planned_date")
      .limit(20),
    supabase
      .from("exams")
      .select("id, name, exam_type, start_date, end_date")
      .eq("school_id", auth.schoolId)
      .eq("is_published", true)
      .is("deleted_at", null)
      .order("start_date", { ascending: false }),
  ]);

  return (
    <StudentAcademicsClient
      marks={(marks ?? []).map((m) => {
        const es = m.exam_subjects as {
          max_marks?: number;
          exams?: { name?: string };
          subjects?: { name?: string; code?: string };
        } | null;
        const max = Number(es?.max_marks ?? 100);
        const obt = m.marks_obtained !== null ? Number(m.marks_obtained) : 0;
        return {
          id: m.id,
          examName: es?.exams?.name ?? "Exam",
          subjectName: es?.subjects?.name ?? "Subject",
          subjectCode: es?.subjects?.code ?? "",
          marksObtained: obt,
          maxMarks: max,
          pct: max > 0 ? Math.round((obt / max) * 100) : 0,
          isAbsent: m.is_absent,
          gradeLetter: m.grade_letter ?? "—",
        };
      })}
      materials={(materials ?? []).map((mat) => ({
        id: mat.id,
        title: mat.title,
        description: mat.description,
        material_type: mat.material_type,
        unit_name: mat.unit_name,
        external_url: mat.external_url,
        file_id: mat.file_id,
        subjectName: (mat.subjects as { name?: string } | null)?.name ?? "Subject",
      }))}
      syllabus={(lessons ?? []).map((l) => {
        const cs = l.class_subjects as { subjects?: { name?: string } } | null;
        return {
          id: l.id,
          unit_title: l.unit_title,
          status: l.status,
          subjectName: cs?.subjects?.name ?? "Subject",
        };
      })}
      exams={exams ?? []}
    />
  );
}
