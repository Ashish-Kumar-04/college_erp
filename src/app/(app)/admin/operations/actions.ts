"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/security/auth-guard";
import { decryptPii, encryptPii } from "@/lib/security/crypto";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { computeGradeLetter } from "@/lib/validators/teacher";
import {
  addExamSubjectSchema,
  calculateOverdueFinePaise,
  createEventSchema,
  createExamSchema,
  issueBookSchema,
  libraryBookSchema,
  publishNoticeSchema,
  transportAssignSchema,
  transportRouteSchema,
  transportStopSchema,
  updateSchoolSettingsSchema,
} from "@/lib/validators/operations";
import type { ActionResult } from "@/app/(app)/admin/actions";

export async function createExamAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = createExamSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: ay } = await supabase
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .single();
    if (!ay) return { ok: false, message: "No active academic year" };

    const { error } = await supabase.from("exams").insert({
      school_id: auth.schoolId,
      academic_year_id: ay.id,
      term_id: parsed.data.term_id,
      name: sanitizePlainText(parsed.data.name),
      exam_type: parsed.data.exam_type,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Exam created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addExamSubjectAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = addExamSubjectSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("exam_subjects").insert({
      school_id: auth.schoolId,
      exam_id: parsed.data.exam_id,
      class_id: parsed.data.class_id,
      subject_id: parsed.data.subject_id,
      exam_date: parsed.data.exam_date,
      max_marks: parsed.data.max_marks,
      pass_marks: parsed.data.pass_marks,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Exam subject scheduled" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function publishAndLockExamAction(examId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });

    const { error: upErr } = await supabase
      .from("exams")
      .update({ is_published: true, is_locked: true })
      .eq("id", examId)
      .eq("school_id", auth.schoolId);
    if (upErr) return { ok: false, message: upErr.message };

    // Lock marks and build report cards per student
    const [{ data: marks }, { data: scale }] = await Promise.all([
      supabase
        .from("marks")
        .select("id, student_id, section_id, marks_obtained, is_absent, exam_subjects!inner(exam_id, max_marks)")
        .eq("exam_subjects.exam_id", examId)
        .is("deleted_at", null),
      supabase
        .from("grade_scales")
        .select("min_pct, max_pct, grade_letter")
        .eq("school_id", auth.schoolId)
        .eq("is_default", true)
        .is("deleted_at", null),
    ]);

    if (marks && marks.length > 0) {
      await supabase
        .from("marks")
        .update({ status: "locked" })
        .in("id", marks.map((m) => m.id));

      const byStudent = new Map<
        string,
        { sectionId: string; obtained: number; max: number }
      >();

      for (const m of marks) {
        const es = m.exam_subjects as { max_marks?: number } | null;
        const curr = byStudent.get(m.student_id) ?? { sectionId: m.section_id, obtained: 0, max: 0 };
        curr.obtained += m.is_absent ? 0 : Number(m.marks_obtained ?? 0);
        curr.max += Number(es?.max_marks ?? 100);
        byStudent.set(m.student_id, curr);
      }

      for (const [studentId, agg] of byStudent.entries()) {
        const pct = agg.max > 0 ? Math.round((agg.obtained / agg.max) * 10000) / 100 : 0;
        const grade = computeGradeLetter(agg.obtained, agg.max, false, scale ?? []);
        const verificationHash = crypto
          .createHash("sha256")
          .update(`${examId}:${studentId}:${agg.obtained}`)
          .digest("hex");

        await supabase.from("report_cards").upsert(
          {
            school_id: auth.schoolId,
            exam_id: examId,
            student_id: studentId,
            section_id: agg.sectionId,
            total_marks: agg.obtained,
            max_total: agg.max,
            percentage: pct,
            overall_grade: grade,
            published_at: new Date().toISOString(),
            verification_hash: verificationHash,
            created_by: auth.userId,
          },
          { onConflict: "school_id,exam_id,student_id" }
        );
      }
    }

    revalidatePath("/admin/operations");
    return { ok: true, message: "Exam published, marks locked & report cards generated" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function addLibraryBookAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "librarian"]);
    const parsed = libraryBookSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid book" };

    const { error } = await supabase.from("library_books").insert({
      school_id: auth.schoolId,
      isbn: parsed.data.isbn || null,
      title: sanitizePlainText(parsed.data.title),
      author: sanitizePlainText(parsed.data.author),
      category: sanitizePlainText(parsed.data.category),
      shelf_code: sanitizePlainText(parsed.data.shelf_code) || null,
      total_copies: parsed.data.total_copies,
      available_copies: parsed.data.total_copies,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Book added to catalog" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function issueLibraryBookAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "librarian"]);
    const parsed = issueBookSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid issue" };

    const { data: book } = await supabase
      .from("library_books")
      .select("id, available_copies")
      .eq("id", parsed.data.book_id)
      .single();
    if (!book || book.available_copies < 1) {
      return { ok: false, message: "No copies available" };
    }

    const dueAt = new Date(Date.now() + parsed.data.due_days * 86400_000).toISOString();
    const { error: iErr } = await supabase.from("library_issues").insert({
      school_id: auth.schoolId,
      book_id: book.id,
      borrower_profile_id: parsed.data.borrower_profile_id,
      issued_by: auth.profileId,
      due_at: dueAt,
      status: "issued",
      created_by: auth.userId,
    });
    if (iErr) return { ok: false, message: iErr.message };

    await supabase
      .from("library_books")
      .update({ available_copies: book.available_copies - 1 })
      .eq("id", book.id);

    revalidatePath("/admin/operations");
    return { ok: true, message: "Book issued" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function returnLibraryBookAction(issueId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireAuth(["super_admin", "admin", "librarian"]);
    const { data: issue } = await supabase
      .from("library_issues")
      .select("id, book_id, due_at, status, library_books(available_copies, total_copies)")
      .eq("id", issueId)
      .single();
    if (!issue || issue.status === "returned") return { ok: false, message: "Already returned" };

    const nowIso = new Date().toISOString();
    const finePaise = calculateOverdueFinePaise(issue.due_at, nowIso);
    const book = issue.library_books as { available_copies?: number; total_copies?: number } | null;

    await supabase
      .from("library_issues")
      .update({
        returned_at: nowIso,
        fine_paise: finePaise,
        status: "returned",
      })
      .eq("id", issue.id);

    if (book) {
      await supabase
        .from("library_books")
        .update({ available_copies: Math.min(book.total_copies ?? 1, (book.available_copies ?? 0) + 1) })
        .eq("id", issue.book_id);
    }

    revalidatePath("/admin/operations");
    return {
      ok: true,
      message: finePaise > 0 ? `Book returned (Fine: ₹${Math.round(finePaise / 100)})` : "Book returned",
    };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createTransportRouteAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "transport_manager"]);
    const parsed = transportRouteSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid route" };

    const { error } = await supabase.from("transport_routes").insert({
      school_id: auth.schoolId,
      route_code: parsed.data.route_code,
      name: sanitizePlainText(parsed.data.name),
      vehicle_no: sanitizePlainText(parsed.data.vehicle_no),
      driver_name: sanitizePlainText(parsed.data.driver_name),
      driver_phone_enc: encryptPii(parsed.data.driver_phone),
      capacity: parsed.data.capacity,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Transport route added" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createTransportStopAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "transport_manager"]);
    const parsed = transportStopSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid stop" };

    const { error } = await supabase.from("transport_stops").insert({
      school_id: auth.schoolId,
      route_id: parsed.data.route_id,
      stop_order: parsed.data.stop_order,
      stop_name: sanitizePlainText(parsed.data.stop_name),
      morning_eta: parsed.data.morning_eta,
      afternoon_eta: parsed.data.afternoon_eta,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Stop added" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function assignTransportAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "transport_manager"]);
    const parsed = transportAssignSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid assignment" };

    const { data: ay } = await supabase
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .single();
    if (!ay) return { ok: false, message: "No active academic year" };

    const { error } = await supabase.from("transport_assignments").upsert(
      {
        school_id: auth.schoolId,
        academic_year_id: ay.id,
        student_id: parsed.data.student_id,
        route_id: parsed.data.route_id,
        stop_id: parsed.data.stop_id,
        is_active: true,
        created_by: auth.userId,
      },
      { onConflict: "school_id,academic_year_id,student_id" }
    );
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Student assigned to transport route" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function publishNoticeAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"]);
    const parsed = publishNoticeSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid notice" };

    const { data: notice, error } = await supabase
      .from("notices")
      .insert({
        school_id: auth.schoolId,
        title: sanitizePlainText(parsed.data.title),
        body: sanitizePlainText(parsed.data.body),
        category: parsed.data.category,
        is_pinned: parsed.data.is_pinned,
        created_by: auth.userId,
      })
      .select("id")
      .single();
    if (error || !notice) return { ok: false, message: error?.message || "Failed" };

    if (parsed.data.target_role) {
      await supabase.from("notice_targets").insert({
        school_id: auth.schoolId,
        notice_id: notice.id,
        target_role: parsed.data.target_role as "student" | "parent" | "teacher",
        created_by: auth.userId,
      });
    }

    revalidatePath("/admin/operations");
    return { ok: true, message: "Notice published" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createEventAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"]);
    const parsed = createEventSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid event" };

    const { error } = await supabase.from("events").insert({
      school_id: auth.schoolId,
      title: sanitizePlainText(parsed.data.title),
      description: sanitizePlainText(parsed.data.description),
      event_type: parsed.data.event_type,
      starts_at: new Date(parsed.data.starts_at).toISOString(),
      ends_at: new Date(parsed.data.ends_at).toISOString(),
      location: sanitizePlainText(parsed.data.location) || null,
      is_club: parsed.data.is_club,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/operations");
    return { ok: true, message: "Event created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateSchoolSettingsAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = updateSchoolSettingsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid settings" };

    await Promise.all([
      supabase.from("settings").upsert(
        {
          school_id: auth.schoolId,
          key: "school_branding",
          value: { tagline: sanitizePlainText(parsed.data.tagline), primaryColor: "#6366F1" },
          is_public: true,
        },
        { onConflict: "school_id,key" }
      ),
      supabase.from("settings").upsert(
        {
          school_id: auth.schoolId,
          key: "school_hours",
          value: {
            start: parsed.data.school_hours_start,
            end: parsed.data.school_hours_end,
            messagingWindowOnly: parsed.data.messaging_window_only,
          },
          is_public: false,
        },
        { onConflict: "school_id,key" }
      ),
      supabase.from("settings").upsert(
        {
          school_id: auth.schoolId,
          key: "ai_feature_flags",
          value: { enabled: parsed.data.ai_enabled, zeroPii: true },
          is_public: false,
        },
        { onConflict: "school_id,key" }
      ),
    ]);

    revalidatePath("/admin/operations");
    return { ok: true, message: "School settings saved" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function readCounsellorDetailsAction(requestId: string): Promise<
  ActionResult<{ message: string | null; notes: string | null }>
> {
  try {
    const { supabase } = await requireAuth(["counsellor", "admin", "super_admin"], { requireAal2: true });
    const { data, error } = await supabase.rpc("read_counsellor_request", {
      p_request_id: requestId,
    });
    if (error || !data?.[0]) return { ok: false, message: error?.message || "Not found" };

    return {
      ok: true,
      message: "Audited READ_SENSITIVE logged",
      data: {
        message: decryptPii(data[0].message_enc),
        notes: decryptPii(data[0].counsellor_notes_enc),
      },
    };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function updateCounsellorRequestAction(input: {
  id: string;
  status: "open" | "scheduled" | "resolved";
  notes: string;
}): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["counsellor", "admin", "super_admin"], { requireAal2: true });
    const { error } = await supabase
      .from("counsellor_requests")
      .update({
        status: input.status,
        assigned_counsellor_id: auth.profileId,
        counsellor_notes_enc: encryptPii(input.notes),
      })
      .eq("id", input.id);
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/wellbeing");
    return { ok: true, message: "Counsellor case updated" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}
