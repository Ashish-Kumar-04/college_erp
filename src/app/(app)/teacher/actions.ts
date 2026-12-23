"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  computeGradeLetter,
  createAssignmentSchema,
  gradeSubmissionSchema,
  isWithinSchoolHours,
  lessonPlanSchema,
  marksBatchSchema,
  ptmSlotSchema,
  sendMessageSchema,
  studentRemarkSchema,
  studyMaterialSchema,
  teacherLeaveSchema,
} from "@/lib/validators/teacher";
import type { ActionResult } from "@/app/(app)/admin/actions";

export async function createAssignmentAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = createAssignmentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: ay } = await supabase
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .single();
    if (!ay) return { ok: false, message: "No active academic year" };

    const { error } = await supabase.from("assignments").insert({
      school_id: auth.schoolId,
      academic_year_id: ay.id,
      section_id: parsed.data.section_id,
      subject_id: parsed.data.subject_id,
      teacher_id: auth.staffId,
      title: sanitizePlainText(parsed.data.title),
      description: sanitizePlainText(parsed.data.description),
      due_at: new Date(parsed.data.due_at).toISOString(),
      max_marks: parsed.data.max_marks,
      attachment_file_ids: parsed.data.attachment_file_ids,
      status: "published",
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/homework");
    revalidatePath("/teacher");
    return { ok: true, message: "Homework published to class" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function gradeSubmissionAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = gradeSubmissionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid grade" };

    const { data: sub, error: fetchErr } = await supabase
      .from("submissions")
      .select("id, student_id, assignments(title, max_marks)")
      .eq("id", parsed.data.submission_id)
      .is("deleted_at", null)
      .single();

    if (fetchErr || !sub) return { ok: false, message: "Submission not found" };

    const assignment = sub.assignments as { title?: string; max_marks?: number } | null;
    if (assignment?.max_marks !== undefined && parsed.data.marks_obtained > assignment.max_marks) {
      return { ok: false, message: `Marks cannot exceed max marks (${assignment.max_marks})` };
    }

    const { error } = await supabase
      .from("submissions")
      .update({
        marks_obtained: parsed.data.marks_obtained,
        feedback: sanitizePlainText(parsed.data.feedback) || null,
        graded_by: auth.staffId,
        graded_at: new Date().toISOString(),
        status: "graded",
      })
      .eq("id", sub.id);

    if (error) return { ok: false, message: error.message };

    // Notify student
    const admin = createAdminClient();
    const { data: stu } = await admin
      .from("students")
      .select("profile_id")
      .eq("id", sub.student_id)
      .single();
    if (stu?.profile_id) {
      await admin.from("notifications").insert({
        school_id: auth.schoolId,
        recipient_profile_id: stu.profile_id,
        title: "Homework Graded",
        body: `${assignment?.title || "Assignment"} graded: ${parsed.data.marks_obtained}/${assignment?.max_marks ?? 20}`,
        channel: "in_app",
        category: "homework",
        action_url: "/student",
        created_by: auth.userId,
      });
    }

    revalidatePath("/teacher/homework");
    revalidatePath("/teacher");
    return { ok: true, message: "Submission graded" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function saveMarksBatchAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = marksBatchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid marks" };

    const { exam_subject_id, section_id, submit_final, entries } = parsed.data;

    const [{ data: examSubj }, { data: scale }] = await Promise.all([
      supabase
        .from("exam_subjects")
        .select("id, max_marks, exams(is_locked)")
        .eq("id", exam_subject_id)
        .single(),
      supabase
        .from("grade_scales")
        .select("min_pct, max_pct, grade_letter")
        .eq("school_id", auth.schoolId)
        .eq("is_default", true)
        .is("deleted_at", null),
    ]);

    if (!examSubj) return { ok: false, message: "Exam subject not found" };
    const exam = examSubj.exams as { is_locked?: boolean } | null;
    if (exam?.is_locked && !["admin", "super_admin"].includes(auth.role)) {
      return { ok: false, message: "Exam is locked by Admin" };
    }

    const maxMarks = Number(examSubj.max_marks);
    const targetStatus = submit_final ? "submitted" : "draft";

    for (const row of entries) {
      if (!row.is_absent && row.marks_obtained !== null && row.marks_obtained > maxMarks) {
        return { ok: false, message: `Marks cannot exceed ${maxMarks}` };
      }

      const grade = computeGradeLetter(row.marks_obtained, maxMarks, row.is_absent, scale ?? []);

      const { data: existing } = await supabase
        .from("marks")
        .select("id, status")
        .eq("exam_subject_id", exam_subject_id)
        .eq("student_id", row.student_id)
        .is("deleted_at", null)
        .maybeSingle();

      if (existing) {
        if (existing.status === "locked" && !["admin", "super_admin"].includes(auth.role)) {
          return { ok: false, message: "Some marks are already locked by Admin" };
        }
        const { error } = await supabase
          .from("marks")
          .update({
            marks_obtained: row.is_absent ? null : row.marks_obtained,
            is_absent: row.is_absent,
            grade_letter: grade,
            remarks: sanitizePlainText(row.remarks) || null,
            status: targetStatus,
            entered_by: auth.staffId,
          })
          .eq("id", existing.id);
        if (error) return { ok: false, message: error.message };
      } else {
        const { error } = await supabase.from("marks").insert({
          school_id: auth.schoolId,
          exam_subject_id,
          student_id: row.student_id,
          section_id,
          marks_obtained: row.is_absent ? null : row.marks_obtained,
          is_absent: row.is_absent,
          grade_letter: grade,
          remarks: sanitizePlainText(row.remarks) || null,
          status: targetStatus,
          entered_by: auth.staffId,
          created_by: auth.userId,
        });
        if (error) return { ok: false, message: error.message };
      }
    }

    revalidatePath("/teacher/marks");
    revalidatePath("/teacher");
    return { ok: true, message: submit_final ? "Marks submitted for Admin lock" : "Marks saved as draft" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createLessonPlanAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = lessonPlanSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("lesson_plans").insert({
      school_id: auth.schoolId,
      class_subject_id: parsed.data.class_subject_id,
      section_id: parsed.data.section_id || null,
      teacher_id: auth.staffId,
      unit_title: sanitizePlainText(parsed.data.unit_title),
      planned_date: parsed.data.planned_date,
      status: parsed.data.status,
      completed_at: parsed.data.status === "completed" ? new Date().toISOString() : null,
      notes: sanitizePlainText(parsed.data.notes) || null,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/classroom");
    return { ok: true, message: "Lesson unit added" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateLessonStatusAction(
  id: string,
  status: "planned" | "in_progress" | "completed"
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    const { error } = await supabase
      .from("lesson_plans")
      .update({
        status,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    if (error) return { ok: false, message: error.message };
    revalidatePath("/teacher/classroom");
    return { ok: true, message: `Lesson marked ${status}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createStudyMaterialAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = studyMaterialSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("study_materials").insert({
      school_id: auth.schoolId,
      class_id: parsed.data.class_id,
      subject_id: parsed.data.subject_id,
      section_id: parsed.data.section_id || null,
      teacher_id: auth.staffId,
      title: sanitizePlainText(parsed.data.title),
      description: sanitizePlainText(parsed.data.description),
      material_type: parsed.data.material_type,
      external_url: parsed.data.external_url || null,
      file_id: parsed.data.file_id || null,
      unit_name: sanitizePlainText(parsed.data.unit_name) || null,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/classroom");
    return { ok: true, message: "Study material published" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createStudentRemarkAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = studentRemarkSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("student_remarks").insert({
      school_id: auth.schoolId,
      student_id: parsed.data.student_id,
      teacher_id: auth.staffId,
      category: parsed.data.category,
      is_positive: parsed.data.is_positive,
      remark: sanitizePlainText(parsed.data.remark),
      visible_to_parent: parsed.data.visible_to_parent,
      visible_to_student: parsed.data.visible_to_student,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/classroom");
    return { ok: true, message: "Student note saved" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function requestTeacherLeaveAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = teacherLeaveSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("leave_requests").insert({
      school_id: auth.schoolId,
      requester_profile_id: auth.profileId,
      staff_id: auth.staffId,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      reason: sanitizePlainText(parsed.data.reason),
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/classroom");
    revalidatePath("/teacher");
    return { ok: true, message: "Leave request submitted for Admin review" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function reviewStudentLeaveAction(
  leaveId: string,
  status: "approved" | "rejected"
): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["class_teacher", "teacher", "admin", "super_admin"]);
    const { error } = await supabase
      .from("leave_requests")
      .update({
        status,
        reviewed_by: auth.profileId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", leaveId);
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher");
    return { ok: true, message: `Student leave ${status}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createPtmSlotAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    if (!auth.staffId) return { ok: false, message: "Staff record required" };

    const parsed = ptmSlotSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("ptm_slots").insert({
      school_id: auth.schoolId,
      teacher_id: auth.staffId,
      slot_date: parsed.data.slot_date,
      start_time: parsed.data.start_time,
      end_time: parsed.data.end_time,
      location_or_link: sanitizePlainText(parsed.data.location_or_link),
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/classroom");
    return { ok: true, message: "PTM slot opened for parents" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function sendThreadMessageAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    const parsed = sendMessageSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid message" };

    // Enforce configurable school-hours messaging rule
    const { data: hoursSetting } = await supabase
      .from("settings")
      .select("value")
      .eq("school_id", auth.schoolId)
      .eq("key", "school_hours")
      .maybeSingle();

    const cfg = (hoursSetting?.value as { start?: string; end?: string; messagingWindowOnly?: boolean } | null) ?? {};
    if (cfg.messagingWindowOnly) {
      const now = new Date();
      const istMinutes = ((now.getUTCHours() * 60 + now.getUTCMinutes() + 330) % 1440);
      if (!isWithinSchoolHours(istMinutes, cfg.start || "08:00", cfg.end || "16:00")) {
        return {
          ok: false,
          message: `School-hours rule active (${cfg.start || "08:00"}–${cfg.end || "16:00"} IST). Messages pause after hours for staff wellbeing.`,
        };
      }
    }

    const { error } = await supabase.from("messages").insert({
      school_id: auth.schoolId,
      thread_id: parsed.data.thread_id,
      sender_profile_id: auth.profileId,
      body: sanitizePlainText(parsed.data.body),
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/teacher/messages");
    return { ok: true, message: "Message sent" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createTeacherThreadAction(input: {
  subject: string;
  thread_type: "parent_teacher" | "student_doubt";
  recipient_profile_id: string;
  student_id?: string | null;
  section_id?: string | null;
  first_message: string;
}): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    const cleanSubject = sanitizePlainText(input.subject);
    const cleanBody = sanitizePlainText(input.first_message);
    if (cleanSubject.length < 2 || cleanBody.length < 1) {
      return { ok: false, message: "Subject and message are required" };
    }

    const { data: thread, error: tErr } = await supabase
      .from("threads")
      .insert({
        school_id: auth.schoolId,
        thread_type: input.thread_type,
        subject: cleanSubject,
        student_id: input.student_id || null,
        section_id: input.section_id || null,
        participant_profile_ids: [auth.profileId, input.recipient_profile_id],
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (tErr || !thread) return { ok: false, message: tErr?.message || "Could not create thread" };

    const { error: mErr } = await supabase.from("messages").insert({
      school_id: auth.schoolId,
      thread_id: thread.id,
      sender_profile_id: auth.profileId,
      body: cleanBody,
      created_by: auth.userId,
    });
    if (mErr) return { ok: false, message: mErr.message };

    revalidatePath("/teacher/messages");
    return { ok: true, message: "Thread started" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function flagMessageAction(messageId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
    const admin = createAdminClient();
    const { data: msg } = await supabase
      .from("messages")
      .select("id, thread_id")
      .eq("id", messageId)
      .single();

    if (!msg) return { ok: false, message: "Message not found" };

    await admin
      .from("messages")
      .update({
        reported_at: new Date().toISOString(),
        reported_by: auth.profileId,
      })
      .eq("id", msg.id);

    await admin.from("threads").update({ moderation_status: "flagged" }).eq("id", msg.thread_id);

    revalidatePath("/teacher/messages");
    return { ok: true, message: "Message flagged for Admin moderation" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}
