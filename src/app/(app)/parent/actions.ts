"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/security/auth-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";
import {
  childLeaveSchema,
  consentUpdateSchema,
  parentThreadSchema,
  ptmBookSchema,
} from "@/lib/validators/parent";
import type { ActionResult } from "@/app/(app)/admin/actions";

export async function applyChildLeaveAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
    const parsed = childLeaveSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("section_id")
      .eq("student_id", parsed.data.student_id)
      .eq("status", "active")
      .is("deleted_at", null)
      .maybeSingle();

    const { error } = await supabase.from("leave_requests").insert({
      school_id: auth.schoolId,
      requester_profile_id: auth.profileId,
      student_id: parsed.data.student_id,
      section_id: enrollment?.section_id || null,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      reason: sanitizePlainText(parsed.data.reason),
      created_by: auth.userId,
    });

    if (error) return { ok: false, message: error.message };
    revalidatePath("/parent/connect");
    return { ok: true, message: "Leave request sent to class teacher" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function bookPtmSlotAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
    if (!auth.guardianId) return { ok: false, message: "Guardian record missing" };

    const parsed = ptmBookSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Invalid PTM slot" };

    const { error } = await supabase
      .from("ptm_slots")
      .update({
        booked_by_guardian_id: auth.guardianId,
        student_id: parsed.data.student_id,
        status: "booked",
      })
      .eq("id", parsed.data.slot_id)
      .eq("status", "available");

    if (error) return { ok: false, message: error.message };
    revalidatePath("/parent/connect");
    return { ok: true, message: "PTM slot booked!" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function cancelPtmSlotAction(slotId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
    if (!auth.guardianId) return { ok: false, message: "Guardian record missing" };

    const { error } = await supabase
      .from("ptm_slots")
      .update({
        booked_by_guardian_id: null,
        student_id: null,
        status: "available",
      })
      .eq("id", slotId)
      .eq("booked_by_guardian_id", auth.guardianId);

    if (error) return { ok: false, message: error.message };
    revalidatePath("/parent/connect");
    return { ok: true, message: "PTM booking cancelled" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateConsentAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
    if (!auth.guardianId) return { ok: false, message: "Guardian record missing" };

    const parsed = consentUpdateSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: "Invalid consent input" };

    const { data: existing } = await supabase
      .from("consents")
      .select("id")
      .eq("student_id", parsed.data.student_id)
      .eq("consent_type", parsed.data.consent_type)
      .is("deleted_at", null)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("consents")
        .update({
          granted: parsed.data.granted,
          granted_at: parsed.data.granted ? new Date().toISOString() : null,
          revoked_at: parsed.data.granted ? null : new Date().toISOString(),
        })
        .eq("id", existing.id);
      if (error) return { ok: false, message: error.message };
    } else {
      const { error } = await supabase.from("consents").insert({
        school_id: auth.schoolId,
        student_id: parsed.data.student_id,
        guardian_id: auth.guardianId,
        consent_type: parsed.data.consent_type,
        granted: parsed.data.granted,
        granted_at: parsed.data.granted ? new Date().toISOString() : null,
        revoked_at: parsed.data.granted ? null : new Date().toISOString(),
        created_by: auth.userId,
      });
      if (error) return { ok: false, message: error.message };
    }

    revalidatePath("/parent/connect");
    return { ok: true, message: parsed.data.granted ? "Consent approved" : "Consent revoked" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function startParentThreadAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
    const parsed = parentThreadSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: thread, error: tErr } = await supabase
      .from("threads")
      .insert({
        school_id: auth.schoolId,
        thread_type: "parent_teacher",
        subject: sanitizePlainText(parsed.data.subject),
        student_id: parsed.data.student_id,
        participant_profile_ids: [auth.profileId, parsed.data.teacher_profile_id],
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (tErr || !thread) return { ok: false, message: tErr?.message || "Could not start chat" };

    await supabase.from("messages").insert({
      school_id: auth.schoolId,
      thread_id: thread.id,
      sender_profile_id: auth.profileId,
      body: sanitizePlainText(parsed.data.message),
      created_by: auth.userId,
    });

    revalidatePath("/parent/connect");
    return { ok: true, message: "Message sent to teacher" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function replyParentThreadAction(threadId: string, body: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent"]);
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

    revalidatePath("/parent/connect");
    return { ok: true, message: "Reply sent" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["parent", "student", "teacher", "class_teacher", "admin"]);
    await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("recipient_profile_id", auth.profileId)
      .is("read_at", null);
    revalidatePath("/parent");
    return { ok: true, message: "All alerts marked read" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}
