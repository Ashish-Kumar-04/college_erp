import { requireAuth } from "@/lib/security/auth-guard";
import { StudentsClient } from "./students-client";

export default async function AdminStudentsPage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin"]);

  const [{ data: students }, { data: sections }, { data: classes }] = await Promise.all([
    supabase
      .from("students_directory_v")
      .select("id, admission_no, first_name, last_name, status, class_id, section_id, roll_no")
      .eq("school_id", auth.schoolId)
      .order("admission_no"),
    supabase
      .from("sections")
      .select("id, class_id, name")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("classes")
      .select("id, name")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
  ]);

  const classMap = new Map((classes ?? []).map((c) => [c.id, c.name]));
  const sectionOptions = (sections ?? []).map((s) => ({
    id: s.id,
    label: `${classMap.get(s.class_id) ?? "Class"} - ${s.name}`,
  }));

  return (
    <StudentsClient
      students={(students ?? []).filter((s): s is NonNullable<typeof s> & { id: string } => Boolean(s.id))}
      sections={sectionOptions}
    />
  );
}
