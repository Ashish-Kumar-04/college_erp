import { requireAuth } from "@/lib/security/auth-guard";
import { HomeworkClient } from "./homework-client";

export default async function TeacherHomeworkPage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const [{ data: teacherAssignments }, { data: assignments }] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("section_id, subject_id, sections(name, classes(name)), subjects(id, name, code)")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    supabase
      .from("assignments")
      .select("id, section_id, subject_id, title, description, due_at, max_marks, status, sections(name, classes(name)), subjects(name)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("due_at", { ascending: false })
      .limit(20),
  ]);

  const assignmentIds = (assignments ?? []).map((a) => a.id);
  const { data: submissions } =
    assignmentIds.length > 0
      ? await supabase
          .from("submissions")
          .select("id, assignment_id, student_id, submitted_at, is_late, note, file_ids, marks_obtained, feedback, status, students(first_name, last_name, admission_no)")
          .in("assignment_id", assignmentIds)
          .is("deleted_at", null)
          .order("submitted_at", { ascending: false })
      : { data: [] };

  const sections = Array.from(
    new Map(
      (teacherAssignments ?? []).map((a) => {
        const sec = a.sections as { name?: string; classes?: { name?: string } } | null;
        return [a.section_id, { id: a.section_id, label: `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` }];
      })
    ).values()
  );

  const subjects = Array.from(
    new Map(
      (teacherAssignments ?? [])
        .filter((a) => Boolean(a.subject_id))
        .map((a) => {
          const sub = a.subjects as { id?: string; name?: string; code?: string } | null;
          return [a.subject_id!, { id: a.subject_id!, name: sub?.name ?? "Subject", code: sub?.code ?? "" }];
        })
    ).values()
  );

  return (
    <HomeworkClient
      sections={sections}
      subjects={subjects}
      assignments={(assignments ?? []).map((a) => {
        const sec = a.sections as { name?: string; classes?: { name?: string } } | null;
        const sub = a.subjects as { name?: string } | null;
        return {
          id: a.id,
          title: a.title,
          description: a.description,
          due_at: a.due_at,
          max_marks: Number(a.max_marks),
          sectionLabel: `${sec?.classes?.name ?? ""} ${sec?.name ?? ""}`.trim(),
          subjectName: sub?.name ?? "Subject",
        };
      })}
      submissions={(submissions ?? []).map((s) => {
        const stu = s.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
        return {
          id: s.id,
          assignment_id: s.assignment_id,
          studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          admissionNo: stu?.admission_no ?? "",
          submitted_at: s.submitted_at,
          is_late: s.is_late,
          note: s.note,
          file_ids: s.file_ids ?? [],
          marks_obtained: s.marks_obtained !== null ? Number(s.marks_obtained) : null,
          feedback: s.feedback,
          status: s.status,
        };
      })}
    />
  );
}
