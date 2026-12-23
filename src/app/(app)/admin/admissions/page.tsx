import { requireAuth } from "@/lib/security/auth-guard";
import { AdmissionsClient } from "./admissions-client";

export default async function AdminAdmissionsPage() {
  const { supabase, auth } = await requireAuth(["super_admin", "admin"]);

  const [{ data: admissions }, { data: sections }, { data: classes }] = await Promise.all([
    supabase
      .from("admissions")
      .select("id, application_no, applicant_name, date_of_birth, gender, guardian_name, guardian_email, previous_school, status, created_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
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

  return <AdmissionsClient admissions={admissions ?? []} sections={sectionOptions} />;
}
