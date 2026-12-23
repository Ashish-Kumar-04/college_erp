import { requireAuth } from "@/lib/security/auth-guard";
import { ClassroomClient } from "./classroom-client";

export default async function TeacherClassroomPage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const [
    { data: teacherAssignments },
    { data: classSubjects },
    { data: lessonPlans },
    { data: studyMaterials },
    { data: students },
    { data: remarks },
    { data: myLeaves },
    { data: ptmSlots },
  ] = await Promise.all([
    supabase
      .from("teacher_assignments")
      .select("section_id, subject_id, sections(id, class_id, name, classes(name)), subjects(id, name)")
      .eq("school_id", auth.schoolId)
      .eq("staff_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null),
    supabase
      .from("class_subjects")
      .select("id, class_id, subject_id, classes(name), subjects(name)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("lesson_plans")
      .select("id, unit_title, planned_date, status, notes")
      .eq("school_id", auth.schoolId)
      .eq("teacher_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null)
      .order("planned_date"),
    supabase
      .from("study_materials")
      .select("id, title, material_type, unit_name, external_url, file_id, subjects(name)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("students_directory_v")
      .select("id, first_name, last_name, admission_no")
      .eq("school_id", auth.schoolId)
      .order("first_name"),
    supabase
      .from("student_remarks")
      .select("id, category, is_positive, remark, created_at, students(first_name, last_name)")
      .eq("school_id", auth.schoolId)
      .eq("teacher_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(15),
    supabase
      .from("leave_requests")
      .select("id, start_date, end_date, reason, status")
      .eq("school_id", auth.schoolId)
      .eq("requester_profile_id", auth.profileId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("ptm_slots")
      .select("id, slot_date, start_time, end_time, location_or_link, status, students(first_name, last_name)")
      .eq("school_id", auth.schoolId)
      .eq("teacher_id", auth.staffId ?? "00000000-0000-0000-0000-000000000000")
      .is("deleted_at", null)
      .order("slot_date"),
  ]);

  const classSubjectOptions = (classSubjects ?? []).map((cs) => {
    const c = cs.classes as { name?: string } | null;
    const s = cs.subjects as { name?: string } | null;
    return { id: cs.id, class_id: cs.class_id, subject_id: cs.subject_id, label: `${c?.name ?? ""} • ${s?.name ?? ""}` };
  });

  const sections = Array.from(
    new Map(
      (teacherAssignments ?? []).map((a) => {
        const sec = a.sections as { name?: string; class_id?: string; classes?: { name?: string } } | null;
        return [
          a.section_id,
          { id: a.section_id, class_id: sec?.class_id ?? "", label: `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` },
        ];
      })
    ).values()
  );

  return (
    <ClassroomClient
      sections={sections}
      classSubjects={classSubjectOptions}
      lessonPlans={lessonPlans ?? []}
      studyMaterials={(studyMaterials ?? []).map((m) => ({
        id: m.id,
        title: m.title,
        material_type: m.material_type,
        unit_name: m.unit_name,
        external_url: m.external_url,
        file_id: m.file_id,
        subjectName: (m.subjects as { name?: string } | null)?.name ?? "Subject",
      }))}
      students={(students ?? []).filter((s): s is NonNullable<typeof s> & { id: string } => Boolean(s.id))}
      remarks={(remarks ?? []).map((r) => {
        const stu = r.students as { first_name?: string; last_name?: string } | null;
        return {
          id: r.id,
          studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          category: r.category,
          is_positive: r.is_positive,
          remark: r.remark,
        };
      })}
      myLeaves={myLeaves ?? []}
      ptmSlots={(ptmSlots ?? []).map((p) => {
        const stu = p.students as { first_name?: string; last_name?: string } | null;
        return {
          id: p.id,
          slot_date: p.slot_date,
          start_time: p.start_time,
          end_time: p.end_time,
          location_or_link: p.location_or_link,
          status: p.status,
          bookedStudent: stu ? `${stu.first_name ?? ""} ${stu.last_name ?? ""}`.trim() : null,
        };
      })}
    />
  );
}
