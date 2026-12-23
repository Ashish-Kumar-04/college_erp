import { requireAuth } from "@/lib/security/auth-guard";
import { WellbeingClient } from "./wellbeing-client";

export default async function AdminWellbeingPage() {
  const { supabase, auth } = await requireAuth(["counsellor", "admin", "super_admin"]);

  const [{ data: requests }, { data: checkins }] = await Promise.all([
    supabase
      .from("counsellor_requests")
      .select("id, urgency, topic, preferred_slot, status, created_at, students(first_name, last_name, admission_no)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    auth.role === "counsellor"
      ? supabase
          .from("wellbeing_checkins")
          .select("mood_score")
          .eq("school_id", auth.schoolId)
          .is("deleted_at", null)
      : Promise.resolve({ data: [] }),
  ]);

  const moodCounts = [1, 2, 3, 4, 5].map((score) => ({
    score,
    count: (checkins ?? []).filter((c) => c.mood_score === score).length,
  }));

  return (
    <WellbeingClient
      role={auth.role}
      moodCounts={moodCounts}
      requests={(requests ?? []).map((r) => {
        const stu = r.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
        return {
          id: r.id,
          urgency: r.urgency,
          topic: r.topic,
          preferred_slot: r.preferred_slot,
          status: r.status,
          created_at: r.created_at,
          studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          admissionNo: stu?.admission_no ?? "",
        };
      })}
    />
  );
}
