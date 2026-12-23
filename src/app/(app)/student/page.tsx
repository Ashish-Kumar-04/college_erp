import { requireAuth } from "@/lib/security/auth-guard";
import { StudentHomeClient } from "./home-client";

export default async function StudentHomePage() {
  const { supabase, auth } = await requireAuth(["student"]);

  const jsDay = new Date().getDay();
  const dayOfWeek = jsDay === 0 ? 7 : jsDay;

  const [{ data: profile }, { data: enrollment }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, xp_points, current_streak, best_streak")
      .eq("id", auth.profileId)
      .single(),
    supabase
      .from("enrollments")
      .select("section_id, class_id, roll_no, sections(name, classes(name))")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .eq("status", "active")
      .is("deleted_at", null)
      .maybeSingle(),
  ]);

  const sectionId = enrollment?.section_id;
  const sec = enrollment?.sections as { name?: string; classes?: { name?: string } } | null;
  const sectionLabel = enrollment ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned";

  const [
    { data: todayPeriods },
    { data: assignments },
    { data: submissions },
    { data: notices },
    { data: upcomingExams },
    { data: remarks },
  ] = await Promise.all([
    sectionId
      ? supabase
          .from("periods")
          .select("id, period_no, start_time, end_time, room_code, subjects(name), staff(profiles(full_name))")
          .eq("section_id", sectionId)
          .eq("day_of_week", dayOfWeek)
          .is("deleted_at", null)
          .order("period_no")
      : Promise.resolve({ data: [] }),
    sectionId
      ? supabase
          .from("assignments")
          .select("id, title, due_at, max_marks, subjects(name)")
          .eq("section_id", sectionId)
          .eq("status", "published")
          .is("deleted_at", null)
          .order("due_at")
          .limit(6)
      : Promise.resolve({ data: [] }),
    supabase
      .from("submissions")
      .select("assignment_id")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    supabase
      .from("notices")
      .select("id, title, body, category, is_pinned, reaction_counts, published_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("is_pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(5),
    supabase
      .from("exams")
      .select("id, name, start_date, exam_type")
      .eq("school_id", auth.schoolId)
      .gte("start_date", new Date().toISOString().slice(0, 10))
      .is("deleted_at", null)
      .order("start_date")
      .limit(2),
    supabase
      .from("student_remarks")
      .select("id, category, is_positive, remark")
      .eq("student_id", auth.studentId ?? "00000000-0000-0000-0000-000000000000")
      .eq("visible_to_student", true)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(3),
  ]);

  const submittedIds = new Set((submissions ?? []).map((s) => s.assignment_id));
  const dueHomework = (assignments ?? [])
    .filter((a) => !submittedIds.has(a.id))
    .map((a) => ({
      id: a.id,
      title: a.title,
      due_at: a.due_at,
      subjectName: (a.subjects as { name?: string } | null)?.name ?? "Subject",
    }));

  return (
    <StudentHomeClient
      firstName={(profile?.full_name || "Student").split(" ")[0]}
      sectionLabel={sectionLabel}
      xpPoints={profile?.xp_points ?? 0}
      currentStreak={profile?.current_streak ?? 0}
      todayPeriods={(todayPeriods ?? []).map((p) => {
        const sub = p.subjects as { name?: string } | null;
        const st = p.staff as { profiles?: { full_name?: string } } | null;
        return {
          id: p.id,
          period_no: p.period_no,
          start_time: p.start_time,
          end_time: p.end_time,
          room_code: p.room_code,
          subject: sub?.name ?? "Class",
          teacher: st?.profiles?.full_name ?? "Teacher",
        };
      })}
      dueHomework={dueHomework}
      notices={(notices ?? []).map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        category: n.category,
        is_pinned: n.is_pinned,
        reaction_counts: (n.reaction_counts as Record<string, number> | null) ?? {},
      }))}
      nextExam={upcomingExams?.[0] ?? null}
      remarks={remarks ?? []}
    />
  );
}
