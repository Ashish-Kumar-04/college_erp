import { requireAuth } from "@/lib/security/auth-guard";
import { AcademicsClient } from "./academics-client";

export default async function AdminAcademicsPage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin"]);

  const [
    { data: academicYears },
    { data: terms },
    { data: classes },
    { data: sections },
    { data: subjects },
    { data: staff },
    { data: assignments },
  ] = await Promise.all([
    supabase
      .from("academic_years")
      .select("id, name, start_date, end_date, is_current")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("start_date", { ascending: false }),
    supabase
      .from("terms")
      .select("id, academic_year_id, name, start_date, end_date, weightage_pct")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("classes")
      .select("id, academic_year_id, name, grade_level, sort_order")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("sort_order"),
    supabase
      .from("sections")
      .select("id, class_id, name, room_code, capacity")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("subjects")
      .select("id, code, name, is_elective, color_token")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("staff_directory_v")
      .select("id, full_name, designation")
      .eq("school_id", auth.schoolId),
    supabase
      .from("teacher_assignments")
      .select("id, section_id, subject_id, staff_id, is_class_teacher")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
  ]);

  return (
    <AcademicsClient
      academicYears={academicYears ?? []}
      terms={terms ?? []}
      classes={classes ?? []}
      sections={sections ?? []}
      subjects={subjects ?? []}
      staff={(staff ?? []).filter((s): s is { id: string; full_name: string; designation: string } => Boolean(s.id))}
      assignments={assignments ?? []}
    />
  );
}
