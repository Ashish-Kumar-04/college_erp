import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { attendanceBatchSchema } from "@/lib/validators/teacher";

export async function POST(request: Request) {
  try {
    const { supabase, auth } = await requireAuth([
      "teacher",
      "class_teacher",
      "admin",
      "super_admin",
    ]);

    const body = await request.json();
    const parsed = attendanceBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid attendance payload" },
        { status: 400 }
      );
    }

    const { section_id, attendance_date, period_id, entries, synced_from_offline, client_temp_id } =
      parsed.data;

    // Verify teacher is assigned to this section (or admin)
    if (!["admin", "super_admin"].includes(auth.role)) {
      if (!auth.staffId) {
        return NextResponse.json({ error: "Staff profile missing" }, { status: 403 });
      }
      const { data: ta } = await supabase
        .from("teacher_assignments")
        .select("id")
        .eq("section_id", section_id)
        .eq("staff_id", auth.staffId)
        .is("deleted_at", null)
        .limit(1)
        .maybeSingle();

      if (!ta) {
        return NextResponse.json(
          { error: "Forbidden: you are not assigned to this section" },
          { status: 403 }
        );
      }
    }

    // Resolve current academic year
    const { data: ay } = await supabase
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .is("deleted_at", null)
      .single();

    if (!ay) {
      return NextResponse.json({ error: "No active academic year" }, { status: 400 });
    }

    // Upsert daily or period attendance cleanly using RLS-checked user client
    let saved = 0;
    const absentStudentIds: string[] = [];

    for (let idx = 0; idx < entries.length; idx++) {
      const entry = entries[idx];
      const tempKey = client_temp_id ? `${client_temp_id}:${entry.student_id}` : null;

      // Check if an existing row exists for this student/date/(period)
      let existingQuery = supabase
        .from("attendance")
        .select("id")
        .eq("school_id", auth.schoolId)
        .eq("student_id", entry.student_id)
        .eq("attendance_date", attendance_date)
        .is("deleted_at", null);

      existingQuery = period_id
        ? existingQuery.eq("period_id", period_id)
        : existingQuery.is("period_id", null);

      const { data: existing } = await existingQuery.maybeSingle();

      if (existing) {
        const { error: upErr } = await supabase
          .from("attendance")
          .update({
            status: entry.status,
            remarks: entry.remarks || null,
            marked_by: auth.profileId,
            synced_from_offline,
          })
          .eq("id", existing.id);
        if (upErr) {
          return NextResponse.json({ error: upErr.message }, { status: 400 });
        }
      } else {
        const { error: insErr } = await supabase.from("attendance").insert({
          school_id: auth.schoolId,
          academic_year_id: ay.id,
          student_id: entry.student_id,
          section_id,
          attendance_date,
          period_id: period_id || null,
          status: entry.status,
          remarks: entry.remarks || null,
          marked_by: auth.profileId,
          synced_from_offline,
          client_temp_id: tempKey,
          created_by: auth.userId,
        });
        // Ignore duplicate client_temp_id on idempotent offline retry
        if (insErr && insErr.code !== "23505") {
          return NextResponse.json({ error: insErr.message }, { status: 400 });
        }
      }

      if (entry.status === "absent") {
        absentStudentIds.push(entry.student_id);
      }
      saved += 1;
    }

    // Dispatch in-app notifications to parents of absent students
    if (absentStudentIds.length > 0) {
      const admin = createAdminClient();
      const { data: links } = await admin
        .from("student_guardians")
        .select("student_id, students(first_name), guardians(profile_id)")
        .in("student_id", absentStudentIds)
        .eq("receive_alerts", true)
        .is("deleted_at", null);

      const notifications = (links ?? [])
        .map((l) => {
          const g = l.guardians as { profile_id?: string | null } | null;
          const stu = l.students as { first_name?: string } | null;
          if (!g?.profile_id) return null;
          return {
            school_id: auth.schoolId,
            recipient_profile_id: g.profile_id,
            title: "Attendance Alert: Absent Today",
            body: `${stu?.first_name ?? "Your child"} was marked absent on ${attendance_date}.`,
            channel: "in_app" as const,
            category: "attendance",
            action_url: "/parent",
            created_by: auth.userId,
          };
        })
        .filter((n): n is NonNullable<typeof n> => n !== null);

      if (notifications.length > 0) {
        await admin.from("notifications").insert(notifications);
      }
    }

    return NextResponse.json({ ok: true, saved, absentAlerts: absentStudentIds.length });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Attendance save failed" }, { status: 500 });
  }
}
