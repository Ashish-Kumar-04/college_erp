import { requireAuth } from "@/lib/security/auth-guard";
import { StudentHubClient } from "./hub-client";

export default async function StudentHubPage() {
  const { supabase, auth } = await requireAuth(["student"]);
  const stuId = auth.studentId ?? "00000000-0000-0000-0000-000000000000";

  const [{ data: profile }, { data: student }, { data: enrollment }, { data: school }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, email, theme, accent_color, leaderboard_opt_in, xp_points, current_streak")
        .eq("id", auth.profileId)
        .single(),
      supabase
        .from("students")
        .select("id, admission_no, first_name, last_name, date_of_birth, blood_group, house_name")
        .eq("id", stuId)
        .single(),
      supabase
        .from("enrollments")
        .select("section_id, roll_no, sections(name, classes(name))")
        .eq("student_id", stuId)
        .eq("status", "active")
        .is("deleted_at", null)
        .maybeSingle(),
      supabase.from("schools").select("name, code").eq("id", auth.schoolId).single(),
    ]);

  const sectionId = enrollment?.section_id;
  const [
    { data: badges },
    { data: leaderboard },
    { data: events },
    { data: signups },
    { data: libraryIssues },
    { data: invoices },
    { data: transport },
    { data: threads },
    { data: messages },
    { data: teachers },
    { data: checkins },
    { data: counsellorReqs },
    { data: consents },
  ] = await Promise.all([
    supabase
      .from("user_badges")
      .select("id, awarded_at, context_note, achievements(name, description, xp_reward)")
      .eq("profile_id", auth.profileId)
      .is("deleted_at", null),
    sectionId && profile?.leaderboard_opt_in
      ? supabase.rpc("get_opt_in_class_leaderboard", { p_section_id: sectionId })
      : Promise.resolve({ data: [] }),
    supabase
      .from("events")
      .select("id, title, description, event_type, starts_at, location, is_club")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("starts_at"),
    supabase
      .from("event_signups")
      .select("event_id, status")
      .eq("profile_id", auth.profileId)
      .is("deleted_at", null),
    supabase
      .from("library_issues")
      .select("id, due_at, status, fine_paise, library_books(title, author)")
      .eq("borrower_profile_id", auth.profileId)
      .is("deleted_at", null),
    supabase
      .from("invoices")
      .select("id, invoice_no, title, due_date, total_paise, paid_paise, status")
      .eq("student_id", stuId)
      .is("deleted_at", null)
      .order("due_date", { ascending: false }),
    supabase
      .from("transport_assignments")
      .select("id, transport_routes(route_code, name, vehicle_no, status_note), transport_stops(stop_name, morning_eta, afternoon_eta)")
      .eq("student_id", stuId)
      .eq("is_active", true)
      .is("deleted_at", null)
      .maybeSingle(),
    supabase
      .from("threads")
      .select("id, subject, thread_type")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("messages")
      .select("id, thread_id, sender_profile_id, body, created_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    supabase
      .from("staff_directory_v")
      .select("profile_id, full_name, designation")
      .eq("school_id", auth.schoolId),
    supabase
      .from("wellbeing_checkins")
      .select("id, mood_score, mood_tag, checkin_date")
      .eq("student_id", stuId)
      .is("deleted_at", null)
      .order("checkin_date", { ascending: false })
      .limit(7),
    supabase
      .from("counsellor_requests")
      .select("id, urgency, topic, status, created_at")
      .eq("student_id", stuId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("consents")
      .select("id, consent_type, granted, granted_at")
      .eq("student_id", stuId)
      .is("deleted_at", null),
  ]);

  const sec = enrollment?.sections as { name?: string; classes?: { name?: string } } | null;

  return (
    <StudentHubClient
      profile={{
        id: auth.profileId,
        full_name: profile?.full_name ?? "Student",
        email: profile?.email ?? auth.email,
        theme: (profile?.theme as "dark" | "light") ?? "dark",
        accent_color: (profile?.accent_color as "indigo" | "emerald" | "rose" | "amber" | "cyan") ?? "indigo",
        leaderboard_opt_in: Boolean(profile?.leaderboard_opt_in),
        xp_points: profile?.xp_points ?? 0,
        current_streak: profile?.current_streak ?? 0,
      }}
      idCard={{
        studentId: stuId,
        schoolName: school?.name ?? "SchoolOS",
        schoolCode: school?.code ?? "SVPS",
        admissionNo: student?.admission_no ?? "",
        fullName: `${student?.first_name ?? ""} ${student?.last_name ?? ""}`.trim(),
        classSection: enrollment ? `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}` : "Unassigned",
        rollNo: enrollment?.roll_no ?? 0,
        dob: student?.date_of_birth ?? "",
        bloodGroup: student?.blood_group ?? "N/A",
        house: student?.house_name ?? "—",
      }}
      badges={(badges ?? []).map((b) => {
        const ach = b.achievements as { name?: string; description?: string; xp_reward?: number } | null;
        return {
          id: b.id,
          name: ach?.name ?? "Badge",
          description: ach?.description ?? "",
          xp_reward: ach?.xp_reward ?? 0,
          context_note: b.context_note,
        };
      })}
      leaderboard={(leaderboard ?? []).map((r) => ({
        rank: Number(r.rank_position),
        profile_id: r.profile_id,
        display_name: r.display_name,
        xp_points: r.xp_points,
        current_streak: r.current_streak,
      }))}
      events={(events ?? []).map((e) => ({
        ...e,
        signedUp: (signups ?? []).some((s) => s.event_id === e.id && s.status === "registered"),
      }))}
      libraryIssues={(libraryIssues ?? []).map((li) => {
        const bk = li.library_books as { title?: string; author?: string } | null;
        return {
          id: li.id,
          title: bk?.title ?? "Book",
          author: bk?.author ?? "",
          due_at: li.due_at,
          status: li.status,
          fine_paise: li.fine_paise,
        };
      })}
      invoices={invoices ?? []}
      transport={
        transport
          ? {
              route: transport.transport_routes as {
                route_code?: string;
                name?: string;
                vehicle_no?: string;
                status_note?: string;
              } | null,
              stop: transport.transport_stops as {
                stop_name?: string;
                morning_eta?: string;
                afternoon_eta?: string;
              } | null,
            }
          : null
      }
      threads={threads ?? []}
      messages={messages ?? []}
      teachers={(teachers ?? [])
        .filter((t): t is typeof t & { profile_id: string } => Boolean(t.profile_id))
        .map((t) => ({ profile_id: t.profile_id, name: `${t.full_name} (${t.designation})` }))}
      checkins={checkins ?? []}
      counsellorReqs={counsellorReqs ?? []}
      consents={consents ?? []}
    />
  );
}
