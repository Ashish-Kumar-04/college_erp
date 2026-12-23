import { requireAuth } from "@/lib/security/auth-guard";
import { StaffClient } from "./staff-client";

export default async function AdminStaffPage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin"]);

  const [{ data: staff }, { data: leaves }] = await Promise.all([
    supabase
      .from("staff_directory_v")
      .select("id, full_name, employee_code, designation, department, is_active")
      .eq("school_id", auth.schoolId)
      .order("employee_code"),
    supabase
      .from("leave_requests")
      .select("id, start_date, end_date, reason, status, staff_id, student_id, created_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <StaffClient
      staff={(staff ?? []).filter((s): s is NonNullable<typeof s> & { id: string } => Boolean(s.id))}
      leaves={leaves ?? []}
    />
  );
}
