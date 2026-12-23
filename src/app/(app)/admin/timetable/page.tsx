import { requireAuth } from "@/lib/security/auth-guard";
import { TimetableClient } from "./timetable-client";

export default async function AdminTimetablePage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin"]);

  const [
    { data: timetables },
    { data: periods },
    { data: sections },
    { data: classes },
    { data: subjects },
    { data: staff },
  ] = await Promise.all([
    supabase
      .from("timetables")
      .select("id, academic_year_id, section_id, name")
      .eq("school_id", auth.schoolId)
      .eq("is_active", true)
      .is("deleted_at", null),
    supabase
      .from("periods")
      .select("id, timetable_id, section_id, day_of_week, period_no, start_time, end_time, subject_id, staff_id, room_code, is_break")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("day_of_week")
      .order("period_no"),
    supabase
      .from("sections")
      .select("id, class_id, name, room_code")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("classes")
      .select("id, name")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("subjects")
      .select("id, code, name")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("staff_directory_v")
      .select("id, full_name")
      .eq("school_id", auth.schoolId),
  ]);

  const classMap = new Map((classes ?? []).map((c) => [c.id, c.name]));
  const sectionOptions = (sections ?? []).map((s) => ({
    id: s.id,
    label: `${classMap.get(s.class_id) ?? "Class"} - ${s.name}`,
    room_code: s.room_code,
  }));

  return (
    <TimetableClient
      timetables={timetables ?? []}
      periods={periods ?? []}
      sections={sectionOptions}
      subjects={subjects ?? []}
      staff={(staff ?? []).filter((s): s is { id: string; full_name: string } => Boolean(s.id))}
    />
  );
}
