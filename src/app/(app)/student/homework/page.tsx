import { requireAuth } from "@/lib/security/auth-guard";
import { StudentHomeworkClient } from "./homework-client";

export default async function StudentHomeworkPage() {
  const { supabase, auth } = await requireAuth(["student"]);

  const { data: enrollment } = await supabase
    .from("enrollments")
    .select("section_id")
    .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
    .eq("status", "active")
    .is("deleted_at", null)
    .maybeSingle();

  const [{ data: assignments }, { data: submissions }] = await Promise.all([
    enrollment?.section_id
      ? supabase
          .from("assignments")
          .select("id, title, description, due_at, max_marks, subjects(name)")
          .eq("section_id", enrollment.section_id)
          .eq("status", "published")
          .is("deleted_at", null)
          .order("due_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      .from("submissions")
      .select("id, assignment_id, submitted_at, is_late, note, marks_obtained, feedback, status")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
  ]);

  const subByAssignment = new Map((submissions ?? []).map((s) => [s.assignment_id, s]));

  return (
    <StudentHomeworkClient
      items={(assignments ?? []).map((a) => {
        const sub = subByAssignment.get(a.id);
        return {
          id: a.id,
          title: a.title,
          description: a.description,
          due_at: a.due_at,
          max_marks: Number(a.max_marks),
          subjectName: (a.subjects as { name?: string } | null)?.name ?? "Subject",
          submission: sub
            ? {
                status: sub.status,
                submitted_at: sub.submitted_at,
                is_late: sub.is_late,
                marks_obtained: sub.marks_obtained !== null ? Number(sub.marks_obtained) : null,
                feedback: sub.feedback,
              }
            : null,
        };
      })}
    />
  );
}
