import { requireAuth } from "@/lib/security/auth-guard";
import { ChildSwitcher, type LinkedChild } from "@/components/modules/child-switcher";
import { ParentConnectClient } from "./connect-client";

export default async function ParentConnectPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { supabase, auth } = await requireAuth(["parent"]);
  const sp = await searchParams;

  const { data: linkedStudents } = await supabase
    .from("students")
    .select("id, first_name, last_name, admission_no")
    .is("deleted_at", null)
    .order("admission_no");

  const studentIds = (linkedStudents ?? []).map((s) => s.id);
  const { data: enrollments } =
    studentIds.length > 0
      ? await supabase
          .from("enrollments")
          .select("student_id, sections(name, classes(name))")
          .in("student_id", studentIds)
          .eq("status", "active")
          .is("deleted_at", null)
      : { data: [] };

  const enrMap = new Map((enrollments ?? []).map((e) => [e.student_id, e]));
  const childrenList: LinkedChild[] = (linkedStudents ?? []).map((s) => {
    const enr = enrMap.get(s.id);
    const sec = enr?.sections as { name?: string; classes?: { name?: string } } | null;
    return {
      id: s.id,
      name: `${s.first_name} ${s.last_name}`.trim(),
      admissionNo: s.admission_no,
      classSection: enr ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned",
    };
  });

  const activeChild = childrenList.find((c) => c.id === sp.child) || childrenList[0];
  if (!activeChild) return null;

  const [
    { data: leaves },
    { data: ptmSlots },
    { data: consents },
    { data: threads },
    { data: messages },
    { data: teachers },
  ] = await Promise.all([
    supabase
      .from("leave_requests")
      .select("id, start_date, end_date, reason, status")
      .eq("student_id", activeChild.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("ptm_slots")
      .select("id, slot_date, start_time, end_time, location_or_link, status, booked_by_guardian_id, staff(profiles(full_name))")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("slot_date"),
    supabase
      .from("consents")
      .select("id, consent_type, granted, granted_at")
      .eq("student_id", activeChild.id)
      .is("deleted_at", null),
    supabase
      .from("threads")
      .select("id, subject, thread_type")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, thread_id, sender_profile_id, body")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at"),
    supabase
      .from("staff_directory_v")
      .select("profile_id, full_name, designation")
      .eq("school_id", auth.schoolId),
  ]);

  return (
    <div className="space-y-4">
      <ChildSwitcher childrenList={childrenList} selectedChildId={activeChild.id} />
      <ParentConnectClient
        profileId={auth.profileId}
        guardianId={auth.guardianId ?? ""}
        child={activeChild}
        leaves={leaves ?? []}
        ptmSlots={(ptmSlots ?? []).map((p) => {
          const st = p.staff as { profiles?: { full_name?: string } } | null;
          return {
            id: p.id,
            slot_date: p.slot_date,
            start_time: p.start_time,
            end_time: p.end_time,
            location_or_link: p.location_or_link,
            status: p.status,
            bookedByMe: Boolean(auth.guardianId && p.booked_by_guardian_id === auth.guardianId),
            teacherName: st?.profiles?.full_name ?? "Teacher",
          };
        })}
        consents={consents ?? []}
        threads={threads ?? []}
        messages={messages ?? []}
        teachers={(teachers ?? [])
          .filter((t): t is typeof t & { profile_id: string } => Boolean(t.profile_id))
          .map((t) => ({ profile_id: t.profile_id, name: `${t.full_name} (${t.designation})` }))}
      />
    </div>
  );
}
