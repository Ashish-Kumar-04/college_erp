"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptPii } from "@/lib/security/crypto";
import {
  academicYearSchema,
  classSchema,
  createStaffSchema,
  detectPeriodClash,
  leaveReviewSchema,
  periodSchema,
  reviewAdmissionSchema,
  sectionSchema,
  subjectSchema,
  teacherAssignmentSchema,
  termSchema,
} from "@/lib/validators/admin";
import { createInvoiceBatchSchema, offlinePaymentSchema } from "@/lib/validators/parent";
import { sendTransactionalEmail } from "@/lib/email/provider";
import { sendWebPushToProfile } from "@/lib/push/vapid";

export type ActionResult<T = unknown> = {
  ok: boolean;
  message: string;
  data?: T;
};

export async function createAcademicYearAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = academicYearSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    if (parsed.data.is_current) {
      await supabase
        .from("academic_years")
        .update({ is_current: false })
        .eq("school_id", auth.schoolId)
        .eq("is_current", true);
    }

    const { error } = await supabase.from("academic_years").insert({
      school_id: auth.schoolId,
      name: parsed.data.name,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      is_current: parsed.data.is_current,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Academic year created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createTermAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = termSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("terms").insert({
      school_id: auth.schoolId,
      academic_year_id: parsed.data.academic_year_id,
      name: parsed.data.name,
      start_date: parsed.data.start_date,
      end_date: parsed.data.end_date,
      weightage_pct: parsed.data.weightage_pct,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Term added" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createClassAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = classSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("classes").insert({
      school_id: auth.schoolId,
      academic_year_id: parsed.data.academic_year_id,
      name: parsed.data.name,
      grade_level: parsed.data.grade_level,
      sort_order: parsed.data.sort_order,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Class created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createSectionAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = sectionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("sections").insert({
      school_id: auth.schoolId,
      class_id: parsed.data.class_id,
      name: parsed.data.name,
      room_code: parsed.data.room_code || null,
      capacity: parsed.data.capacity,
      class_teacher_id: parsed.data.class_teacher_id || null,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Section created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createSubjectAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = subjectSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("subjects").insert({
      school_id: auth.schoolId,
      code: parsed.data.code,
      name: parsed.data.name,
      is_elective: parsed.data.is_elective,
      color_token: parsed.data.color_token,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Subject created" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function assignTeacherAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = teacherAssignmentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase.from("teacher_assignments").insert({
      school_id: auth.schoolId,
      academic_year_id: parsed.data.academic_year_id,
      section_id: parsed.data.section_id,
      subject_id: parsed.data.subject_id || null,
      staff_id: parsed.data.staff_id,
      is_class_teacher: parsed.data.is_class_teacher,
      created_by: auth.userId,
    });
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/academics");
    return { ok: true, message: "Teacher assigned to section" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function reviewAdmissionAction(input: unknown): Promise<ActionResult> {
  try {
    const { auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = reviewAdmissionSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const admin = createAdminClient();
    const { data: adm, error: admErr } = await admin
      .from("admissions")
      .select("*")
      .eq("id", parsed.data.admission_id)
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .single();

    if (admErr || !adm) return { ok: false, message: "Admission record not found" };
    if (adm.status === "approved") return { ok: false, message: "Application already approved" };

    if (parsed.data.decision === "reject") {
      await admin
        .from("admissions")
        .update({
          status: "rejected",
          review_notes: parsed.data.review_notes || "Not approved",
          reviewed_by: auth.profileId,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", adm.id);

      revalidatePath("/admin/admissions");
      return { ok: true, message: "Application rejected" };
    }

    if (!parsed.data.section_id) {
      return { ok: false, message: "Select a target section before approving" };
    }

    const { data: sec } = await admin
      .from("sections")
      .select("id, class_id")
      .eq("id", parsed.data.section_id)
      .eq("school_id", auth.schoolId)
      .single();
    if (!sec) return { ok: false, message: "Invalid target section" };

    const { data: currentAy } = await admin
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .single();
    if (!currentAy) return { ok: false, message: "No active academic year" };

    const nameParts = adm.applicant_name.trim().split(/\s+/);
    const firstName = nameParts[0] || adm.applicant_name;
    const lastName = nameParts.slice(1).join(" ");
    const admNo = `SVPS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const studentEmail = `${firstName.toLowerCase().replace(/[^a-z0-9]/g, "")}.${Math.floor(100 + Math.random() * 900)}@svps.edu.in`;
    const tempPassword = `Svps!${crypto.randomBytes(6).toString("hex")}`;

    const { data: authUser, error: uErr } = await admin.auth.admin.createUser({
      email: studentEmail,
      password: tempPassword,
      email_confirm: true,
    });
    if (uErr || !authUser.user) return { ok: false, message: uErr?.message || "Failed to provision user" };

    const { data: profile, error: pErr } = await admin
      .from("profiles")
      .insert({
        school_id: auth.schoolId,
        user_id: authUser.user.id,
        role: "student",
        full_name: adm.applicant_name,
        email: studentEmail,
        must_reset_password: true,
        created_by: auth.userId,
      })
      .select("id")
      .single();
    if (pErr || !profile) return { ok: false, message: pErr?.message || "Profile creation failed" };

    const { data: student, error: sErr } = await admin
      .from("students")
      .insert({
        school_id: auth.schoolId,
        profile_id: profile.id,
        admission_no: admNo,
        first_name: firstName,
        last_name: lastName,
        date_of_birth: adm.date_of_birth,
        gender: adm.gender,
        phone_enc: adm.guardian_phone_enc,
        address_enc: adm.address_enc,
        created_by: auth.userId,
      })
      .select("id")
      .single();
    if (sErr || !student) return { ok: false, message: sErr?.message || "Student creation failed" };

    const { count: existingRollCount } = await admin
      .from("enrollments")
      .select("id", { count: "exact", head: true })
      .eq("section_id", sec.id)
      .eq("academic_year_id", currentAy.id);

    await admin.from("enrollments").insert({
      school_id: auth.schoolId,
      academic_year_id: currentAy.id,
      student_id: student.id,
      class_id: sec.class_id,
      section_id: sec.id,
      roll_no: (existingRollCount ?? 0) + 1,
      created_by: auth.userId,
    });

    const { data: guardian } = await admin
      .from("guardians")
      .insert({
        school_id: auth.schoolId,
        full_name: adm.guardian_name,
        email: adm.guardian_email,
        phone_enc: adm.guardian_phone_enc,
        address_enc: adm.address_enc,
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (guardian) {
      await admin.from("student_guardians").insert({
        school_id: auth.schoolId,
        student_id: student.id,
        guardian_id: guardian.id,
        relationship: "guardian",
        is_primary: true,
        created_by: auth.userId,
      });

      await admin.from("consents").insert({
        school_id: auth.schoolId,
        student_id: student.id,
        guardian_id: guardian.id,
        consent_type: "dpdp_account",
        granted: true,
        granted_at: new Date().toISOString(),
        created_by: auth.userId,
      });
    }

    await admin
      .from("admissions")
      .update({
        status: "approved",
        approved_student_id: student.id,
        reviewed_by: auth.profileId,
        reviewed_at: new Date().toISOString(),
        review_notes: parsed.data.review_notes || "Approved & enrolled",
      })
      .eq("id", adm.id);

    revalidatePath("/admin/admissions");
    revalidatePath("/admin/students");
    revalidatePath("/admin");
    return { ok: true, message: `Approved! Admission #${admNo} (${studentEmail})` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Approval failed" };
  }
}

export async function createStaffAction(input: unknown): Promise<ActionResult> {
  try {
    const { auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = createStaffSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const admin = createAdminClient();
    const tempPassword = `Svps!${crypto.randomBytes(6).toString("hex")}`;

    const { data: authUser, error: uErr } = await admin.auth.admin.createUser({
      email: parsed.data.email.toLowerCase(),
      password: tempPassword,
      email_confirm: true,
    });
    if (uErr || !authUser.user) return { ok: false, message: uErr?.message || "Could not create user" };

    const { data: profile, error: pErr } = await admin
      .from("profiles")
      .insert({
        school_id: auth.schoolId,
        user_id: authUser.user.id,
        role: parsed.data.role,
        full_name: parsed.data.full_name,
        email: parsed.data.email.toLowerCase(),
        must_reset_password: true,
        created_by: auth.userId,
      })
      .select("id")
      .single();
    if (pErr || !profile) return { ok: false, message: pErr?.message || "Profile insert failed" };

    const { error: sErr } = await admin.from("staff").insert({
      school_id: auth.schoolId,
      profile_id: profile.id,
      employee_code: parsed.data.employee_code,
      designation: parsed.data.designation,
      department: parsed.data.department,
      phone_enc: encryptPii(parsed.data.phone),
      created_by: auth.userId,
    });
    if (sErr) return { ok: false, message: sErr.message };

    revalidatePath("/admin/staff");
    return { ok: true, message: `Staff member ${parsed.data.full_name} added` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function reviewLeaveAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = leaveReviewSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { error } = await supabase
      .from("leave_requests")
      .update({
        status: parsed.data.status,
        review_note: parsed.data.review_note || null,
        reviewed_by: auth.profileId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", parsed.data.leave_id)
      .eq("school_id", auth.schoolId);

    if (error) return { ok: false, message: error.message };
    revalidatePath("/admin/staff");
    return { ok: true, message: `Leave marked ${parsed.data.status}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function createTimetablePeriodAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const parsed = periodSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const { data: existing } = await supabase
      .from("periods")
      .select("id, timetable_id, section_id, day_of_week, period_no, staff_id, room_code, is_break")
      .eq("school_id", auth.schoolId)
      .eq("academic_year_id", parsed.data.academic_year_id)
      .eq("day_of_week", parsed.data.day_of_week)
      .eq("period_no", parsed.data.period_no)
      .is("deleted_at", null);

    const clash = detectPeriodClash(parsed.data, existing ?? []);
    if (clash.hasClash) {
      return { ok: false, message: clash.reasons.join(" ") };
    }

    const { error } = await supabase.from("periods").insert({
      school_id: auth.schoolId,
      academic_year_id: parsed.data.academic_year_id,
      timetable_id: parsed.data.timetable_id,
      section_id: parsed.data.section_id,
      day_of_week: parsed.data.day_of_week,
      period_no: parsed.data.period_no,
      start_time: parsed.data.start_time,
      end_time: parsed.data.end_time,
      subject_id: parsed.data.subject_id || null,
      staff_id: parsed.data.staff_id || null,
      room_code: parsed.data.room_code || null,
      is_break: parsed.data.is_break,
      created_by: auth.userId,
    });
    if (error) {
      if (error.code === "23505") {
        return { ok: false, message: "Database clash constraint: Teacher, Room, or Section is already booked for this slot." };
      }
      return { ok: false, message: error.message };
    }

    revalidatePath("/admin/timetable");
    return { ok: true, message: "Period added to timetable" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function softDeletePeriodAction(periodId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const { error } = await supabase
      .from("periods")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", periodId)
      .eq("school_id", auth.schoolId);

    if (error) return { ok: false, message: error.message };
    revalidatePath("/admin/timetable");
    return { ok: true, message: "Period slot removed" };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function readStudentSensitiveAction(studentId: string) {
  const { supabase } = await requireAuth(["super_admin", "admin", "counsellor"]);
  const { data, error } = await supabase.rpc("read_student_sensitive_record", {
    p_student_id: studentId,
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true, record: data?.[0] ?? null };
}

export async function createInvoiceBatchAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "accountant"], { requireAal2: true });
    const parsed = createInvoiceBatchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid input" };

    const [{ data: ay }, { data: enrollments }] = await Promise.all([
      supabase
        .from("academic_years")
        .select("id")
        .eq("school_id", auth.schoolId)
        .eq("is_current", true)
        .single(),
      supabase
        .from("enrollments")
        .select("student_id")
        .eq("section_id", parsed.data.section_id)
        .eq("status", "active")
        .is("deleted_at", null),
    ]);

    if (!ay) return { ok: false, message: "No active academic year" };
    if (!enrollments || enrollments.length === 0) return { ok: false, message: "No enrolled students in section" };

    const total = Math.max(0, parsed.data.subtotal_paise - parsed.data.concession_paise);
    const rows = enrollments.map((e, idx) => ({
      school_id: auth.schoolId,
      academic_year_id: ay.id,
      student_id: e.student_id,
      invoice_no: `INV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}-${idx + 1}`,
      title: parsed.data.title,
      due_date: parsed.data.due_date,
      subtotal_paise: parsed.data.subtotal_paise,
      concession_paise: parsed.data.concession_paise,
      total_paise: total,
      status: "pending" as const,
      created_by: auth.userId,
    }));

    const { error } = await supabase.from("invoices").insert(rows);
    if (error) return { ok: false, message: error.message };

    revalidatePath("/admin/fees");
    return { ok: true, message: `Generated ${rows.length} invoice(s)` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function recordOfflinePaymentAction(input: unknown): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "accountant"], { requireAal2: true });
    const parsed = offlinePaymentSchema.safeParse(input);
    if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message || "Invalid payment" };

    const { data: inv } = await supabase
      .from("invoices")
      .select("id, student_id, total_paise, paid_paise")
      .eq("id", parsed.data.invoice_id)
      .eq("school_id", auth.schoolId)
      .single();
    if (!inv) return { ok: false, message: "Invoice not found" };

    const { data: payment, error: pErr } = await supabase
      .from("payments")
      .insert({
        school_id: auth.schoolId,
        invoice_id: inv.id,
        student_id: inv.student_id,
        amount_paise: parsed.data.amount_paise,
        provider: parsed.data.provider,
        provider_payment_id: parsed.data.reference_no || `OFF-${Date.now()}`,
        idempotency_key: `offline_${inv.id}_${Date.now()}`,
        status: "captured",
        paid_at: new Date().toISOString(),
        recorded_by: auth.profileId,
        created_by: auth.userId,
      })
      .select("id")
      .single();
    if (pErr || !payment) return { ok: false, message: pErr?.message || "Payment failed" };

    const receiptNo = `RCPT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 89999)}`;
    const verificationHash = crypto
      .createHash("sha256")
      .update(`${payment.id}:${receiptNo}`)
      .digest("hex");

    await supabase.from("receipts").insert({
      school_id: auth.schoolId,
      payment_id: payment.id,
      invoice_id: inv.id,
      student_id: inv.student_id,
      receipt_no: receiptNo,
      verification_hash: verificationHash,
      created_by: auth.userId,
    });

    revalidatePath("/admin/fees");
    return { ok: true, message: `Recorded payment & issued ${receiptNo}` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}

export async function sendFeeReminderAction(invoiceId: string): Promise<ActionResult> {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "accountant"]);
    const { data: inv } = await supabase
      .from("invoices")
      .select("id, invoice_no, title, total_paise, paid_paise, student_id, students(first_name)")
      .eq("id", invoiceId)
      .single();
    if (!inv) return { ok: false, message: "Invoice not found" };

    const balance = Math.max(0, Number(inv.total_paise) - Number(inv.paid_paise));
    const stuName = (inv.students as { first_name?: string } | null)?.first_name ?? "Student";

    const admin = createAdminClient();
    const { data: links } = await admin
      .from("student_guardians")
      .select("guardians(profile_id, email)")
      .eq("student_id", inv.student_id)
      .eq("receive_alerts", true)
      .is("deleted_at", null);

    let sentCount = 0;
    for (const l of links ?? []) {
      const g = l.guardians as { profile_id?: string | null; email?: string } | null;
      if (g?.profile_id) {
        await admin.from("notifications").insert({
          school_id: auth.schoolId,
          recipient_profile_id: g.profile_id,
          title: `Fee Reminder: ${inv.title}`,
          body: `${stuName} has a pending balance of ₹${Math.round(balance / 100)} (${inv.invoice_no}).`,
          channel: "in_app",
          category: "fee",
          action_url: "/parent/fees",
          created_by: auth.userId,
        });
        await sendWebPushToProfile(g.profile_id, {
          title: `Fee Reminder: ${inv.title}`,
          body: `Pending ₹${Math.round(balance / 100)} for ${stuName}`,
          url: "/parent/fees",
        });
      }
      if (g?.email) {
        await sendTransactionalEmail({
          to: g.email,
          subject: `Fee Reminder (${inv.invoice_no}) — ${stuName}`,
          html: `<p>Pending balance of ₹${Math.round(balance / 100)} for ${inv.title}.</p>`,
        });
      }
      sentCount += 1;
    }

    return { ok: true, message: `Fee reminder dispatched to ${sentCount} guardian(s)` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Failed" };
  }
}
