"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptPii } from "@/lib/security/crypto";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  counsellorRequestSchema,
  noticeReactionSchema,
  studentDoubtThreadSchema,
  studentPrefsSchema,
  submitHomeworkSchema,
  wellbeingCheckinSchema,
} from "@/lib/validators/student";
import type { ActionResult } from "@/app/(app)/admin/actions";

export async function reactToNoticeAction(input: unknown): Promise<ActionResult<Record<string, number>>> {
  try {
    const { supabase, auth } = await requireAuth(["student", "parent", "teacher", "class_teacher", "admin"]);
    const parsed = noticeReactionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Invalid reaction" };

    // Verify caller can read this notice via RLS
    const { data: notice } = await supabase
      .from("notices")
      .select("id, reaction_counts")
      .eq("id", parsed.data.notice_id)
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .single();

    if (!notice) return { ok: false, message: "Notice not found" };

    const counts = { ...((notice.reaction_counts as Record<string, number> | null) ?? {}) };
    counts[parsed.data.emoji] = (counts[parsed.data.emoji] ?? 0) + 1;

    const admin = createAdminClient();
    await admin.from("notices").update({ reaction_counts: counts }).eq("id", notice.id);

    revalidatePath("/student");
    return { ok: true, message: "Reacted!", data: counts };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function submitHomeworkAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    if (!auth.studentId) return { ok: false, message: "Student record missing" };

    const parsed = submitHomeworkSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid submission" };

    const { data: assignment, error: aErr } = await supabase
      .from("assignments")
      .select("id, due_at, title")
      .eq("id", parsed.data.assignment_id)
      .eq("status", "published")
      .is("deleted_at", null)
      .single();

    if (aErr || !assignment) return { ok: false, message: "Assignment unavailable" };

    const isLate = Date.now() > new Date(assignment.due_at).getTime();

    const { data: existing } = await supabase
      .from("submissions")
      .select("id")
      .eq("assignment_id", assignment.id)
      .eq("student_id", auth.studentId)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("submissions")
        .update({
          note: sanitizePlainText(parsed.data.note) || null,
          file_ids: parsed.data.file_ids,
          submitted_at: new Date().toISOString(),
          is_late: isLate,
        })
        .eq("id", existing.id);
      if (error) return { ok: false, message: error.message };
    } else {
      const { error } = await supabase.from("submissions").insert({
        school_id: auth.schoolId,
        assignment_id: assignment.id,
        student_id: auth.studentId,
        is_late: isLate,
        note: sanitizePlainText(parsed.data.note) || null,
        file_ids: parsed.data.file_ids,
        status: "submitted",
        created_by: auth.userId,
      });
      if (error) return { ok: false, message: error.message };

      // Award healthy effort XP (+25 on time, +10 late) via server admin
      const admin = createAdminClient();
      const { data: prof } = await admin
        .from("profiles")
        .select("xp_points")
        .eq("id", auth.profileId)
        .single();
      if (prof) {
        await admin
          .from("profiles")
          .update({ xp_points: prof.xp_points + (isLate ? 10 : 25) })
          .eq("id", auth.profileId);
      }
    }

    revalidatePath("/student/homework");
    revalidatePath("/student");
    return { ok: true, message: isLate ? "Submitted (+10 XP)" : "Submitted on time! (+25 XP)" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function submitWellbeingCheckinAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    if (!auth.studentId) return { ok: false, message: "Student record missing" };

    const parsed = wellbeingCheckinSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid check-in" };

    const { error } = await supabase.from("wellbeing_checkins").insert({
      school_id: auth.schoolId,
      student_id: auth.studentId,
      mood_score: parsed.data.mood_score,
      mood_tag: sanitizePlainText(parsed.data.mood_tag) || null,
      note_enc: encryptPii(parsed.data.note),
      is_anonymous: parsed.data.is_anonymous,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/student");
    revalidatePath("/student/hub");
    return { ok: true, message: "Private mood check-in saved" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createCounsellorRequestAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    if (!auth.studentId) return { ok: false, message: "Student record missing" };

    const parsed = counsellorRequestSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid request" };

    const { error } = await supabase.from("counsellor_requests").insert({
      school_id: auth.schoolId,
      student_id: auth.studentId,
      urgency: parsed.data.urgency,
      topic: sanitizePlainText(parsed.data.topic),
      preferred_slot: sanitizePlainText(parsed.data.preferred_slot) || null,
      message_enc: encryptPii(parsed.data.message),
      status: "open",
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/student/hub");
    return { ok: true, message: "Confidential counsellor request sent" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function toggleEventSignupAction(eventId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    const { data: existing } = await supabase
      .from("event_signups")
      .select("id, status")
      .eq("event_id", eventId)
      .eq("profile_id", auth.profileId)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      const nextStatus = existing.status === "cancelled" ? "registered" : "cancelled";
      await supabase.from("event_signups").update({ status: nextStatus }).eq("id", existing.id);
      revalidatePath("/student/hub");
      return { ok: true, message: nextStatus === "registered" ? "Joined event!" : "Registration cancelled" };
    }

    const { error } = await supabase.from("event_signups").insert({
      school_id: auth.schoolId,
      event_id: eventId,
      profile_id: auth.profileId,
      student_id: auth.studentId,
      status: "registered",
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/student/hub");
    return { ok: true, message: "Registered for event!" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createStudentDoubtAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    const parsed = studentDoubtThreadSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: thread, error: tErr } = await supabase
      .from("threads")
      .insert({
        school_id: auth.schoolId,
        thread_type: "student_doubt",
        subject: sanitizePlainText(parsed.data.subject),
        student_id: auth.studentId,
        participant_profile_ids: [auth.profileId, parsed.data.teacher_profile_id],
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (tErr || !thread) return { ok: false, message: tErr?.message || "Failed to open doubt thread" };

    await supabase.from("messages").insert({
      school_id: auth.schoolId,
      thread_id: thread.id,
      sender_profile_id: auth.profileId,
      body: sanitizePlainText(parsed.data.question),
      created_by: auth.userId,
    });

    revalidatePath("/student/hub");
    return { ok: true, message: "Question sent to teacher!" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function replyStudentThreadAction(threadId: string, body: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    const clean = sanitizePlainText(body);
    if (!clean) return { ok: false, message: "Message cannot be empty" };

    const { error } = await supabase.from("messages").insert({
      school_id: auth.schoolId,
      thread_id: threadId,
      sender_profile_id: auth.profileId,
      body: clean,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/student/hub");
    return { ok: true, message: "Reply sent" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateStudentPrefsAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    const parsed = studentPrefsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Invalid preferences" };

    const { error } = await supabase
      .from("profiles")
      .update({
        leaderboard_opt_in: parsed.data.leaderboard_opt_in,
        accent_color: parsed.data.accent_color,
        theme: parsed.data.theme,
      })
      .eq("id", auth.profileId);

    if (error) return { ok: false, message: error.message };
    revalidatePath("/student/hub");
    revalidatePath("/student");
    return { ok: true, message: "Preferences updated" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function exportMyDataAction(): Promise<ActionResult<Record<string, unknown>>> {
  try {
    const { supabase, auth } = await requireAuth(["student"]);
    if (!auth.studentId) return { ok: false, message: "Student record missing" };

    const [
      { data: profile },
      { data: student },
      { data: attendance },
      { data: marks },
      { data: consents },
      { data: badges },
    ] = await Promise.all([
      supabase.from("profiles").select("full_name, email, preferred_lang, xp_points, current_streak, leaderboard_opt_in").eq("id", auth.profileId).single(),
      supabase.from("students").select("admission_no, first_name, last_name, date_of_birth, gender, blood_group, house_name, status").eq("id", auth.studentId).single(),
      supabase.from("attendance").select("attendance_date, status").eq("student_id", auth.studentId).is("deleted_at", null).limit(90),
      supabase.from("marks").select("marks_obtained, grade_letter, is_absent").eq("student_id", auth.studentId).is("deleted_at", null),
      supabase.from("consents").select("consent_type, granted, granted_at").eq("student_id", auth.studentId).is("deleted_at", null),
      supabase.from("user_badges").select("awarded_at, achievements(name, description)").eq("profile_id", auth.profileId).is("deleted_at", null),
    ]);

    return {
      ok: true,
      message: "Personal data archive ready",
      data: {
        exportedAt: new Date().toISOString(),
        profile,
        student,
        attendanceCount: attendance?.length ?? 0,
        attendance,
        marks,
        consents,
        badges,
      },
    };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Export failed" };
  }
}
