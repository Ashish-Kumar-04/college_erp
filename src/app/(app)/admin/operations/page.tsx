import { requireAuth } from "@/lib/security/auth-guard";
import { OperationsClient } from "./operations-client";

export default async function AdminOperationsPage() {
  const { supabase, auth } = await requireAuth([
    "super_admin",
    "admin",
    "librarian",
    "transport_manager",
  ]);

  const [
    { data: terms },
    { data: classes },
    { data: subjects },
    { data: exams },
    { data: reportCards },
    { data: books },
    { data: issues },
    { data: profiles },
    { data: routes },
    { data: stops },
    { data: students },
    { data: notices },
    { data: events },
    { data: audits },
    { data: settings },
  ] = await Promise.all([
    supabase.from("terms").select("id, name").eq("school_id", auth.schoolId).is("deleted_at", null),
    supabase.from("classes").select("id, name").eq("school_id", auth.schoolId).is("deleted_at", null),
    supabase.from("subjects").select("id, name, code").eq("school_id", auth.schoolId).is("deleted_at", null),
    supabase
      .from("exams")
      .select("id, name, exam_type, start_date, end_date, is_published, is_locked")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("start_date", { ascending: false }),
    supabase
      .from("report_cards")
      .select("id, percentage, overall_grade, exams(name), students(first_name, last_name, admission_no)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .limit(20),
    supabase
      .from("library_books")
      .select("id, isbn, title, author, category, shelf_code, total_copies, available_copies")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("title"),
    supabase
      .from("library_issues")
      .select("id, status, due_at, fine_paise, library_books(title), profiles!library_issues_borrower_profile_id_fkey(full_name)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("issued_at", { ascending: false })
      .limit(20),
    supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .limit(40),
    supabase
      .from("transport_routes")
      .select("id, route_code, name, vehicle_no, driver_name, capacity, status_note")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
    supabase
      .from("transport_stops")
      .select("id, route_id, stop_order, stop_name, morning_eta, afternoon_eta")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("stop_order"),
    supabase
      .from("students_directory_v")
      .select("id, first_name, last_name, admission_no")
      .eq("school_id", auth.schoolId)
      .order("admission_no"),
    supabase
      .from("notices")
      .select("id, title, category, is_pinned, published_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("published_at", { ascending: false })
      .limit(10),
    supabase
      .from("events")
      .select("id, title, event_type, starts_at, location, is_club")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("starts_at", { ascending: false })
      .limit(10),
    supabase
      .from("audit_logs")
      .select("id, action, table_name, actor_role, prev_hash, entry_hash, created_at")
      .eq("school_id", auth.schoolId)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("settings")
      .select("key, value")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null),
  ]);

  const settingsMap = new Map((settings ?? []).map((s) => [s.key, s.value as Record<string, unknown>]));

  return (
    <OperationsClient
      terms={terms ?? []}
      classes={classes ?? []}
      subjects={subjects ?? []}
      exams={exams ?? []}
      reportCards={(reportCards ?? []).map((rc) => {
        const stu = rc.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
        return {
          id: rc.id,
          examName: (rc.exams as { name?: string } | null)?.name ?? "Exam",
          studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
          admissionNo: stu?.admission_no ?? "",
          percentage: Number(rc.percentage),
          overallGrade: rc.overall_grade ?? "-",
        };
      })}
      books={books ?? []}
      issues={(issues ?? []).map((i) => ({
        id: i.id,
        status: i.status,
        due_at: i.due_at,
        fine_paise: Number(i.fine_paise),
        bookTitle: (i.library_books as { title?: string } | null)?.title ?? "Book",
        borrowerName:
          (i.profiles as { full_name?: string } | null)?.full_name ?? "Member",
      }))}
      borrowers={profiles ?? []}
      routes={routes ?? []}
      stops={stops ?? []}
      students={(students ?? []).filter((s): s is NonNullable<typeof s> & { id: string } => Boolean(s.id))}
      notices={notices ?? []}
      events={events ?? []}
      audits={audits ?? []}
      initialSettings={{
        tagline: String(settingsMap.get("school_branding")?.tagline ?? "Learn Boldly. Stay Curious."),
        start: String(settingsMap.get("school_hours")?.start ?? "08:00"),
        end: String(settingsMap.get("school_hours")?.end ?? "16:00"),
        messagingWindowOnly: Boolean(settingsMap.get("school_hours")?.messagingWindowOnly ?? true),
        aiEnabled: Boolean(settingsMap.get("ai_feature_flags")?.enabled ?? false),
      }}
    />
  );
}
