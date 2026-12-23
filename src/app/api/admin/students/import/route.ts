import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { csvStudentRowSchema } from "@/lib/validators/admin";
import { encryptPii } from "@/lib/security/crypto";

export async function POST(request: Request) {
  try {
    const { auth } = await requireAuth(["super_admin", "admin"], { requireAal2: true });
    const body = (await request.json()) as { rows?: unknown[] };

    if (!Array.isArray(body.rows) || body.rows.length === 0 || body.rows.length > 200) {
      return NextResponse.json(
        { error: "Provide between 1 and 200 student rows per import batch" },
        { status: 400 }
      );
    }

    const admin = createAdminClient();
    const { data: currentAy } = await admin
      .from("academic_years")
      .select("id")
      .eq("school_id", auth.schoolId)
      .eq("is_current", true)
      .is("deleted_at", null)
      .single();

    if (!currentAy) {
      return NextResponse.json({ error: "No current academic year configured" }, { status: 400 });
    }

    const { data: sections } = await admin
      .from("sections")
      .select("id, class_id")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null);

    const sectionClassMap = new Map((sections ?? []).map((s) => [s.id, s.class_id]));

    let imported = 0;
    const errors: Array<{ row: number; message: string }> = [];

    for (let i = 0; i < body.rows.length; i++) {
      const parsed = csvStudentRowSchema.safeParse(body.rows[i]);
      if (!parsed.success) {
        errors.push({ row: i + 1, message: parsed.error.issues[0]?.message || "Invalid row" });
        continue;
      }

      const row = parsed.data;
      const classId = sectionClassMap.get(row.section_id);
      if (!classId) {
        errors.push({ row: i + 1, message: "Section does not belong to this school" });
        continue;
      }

      const tempPassword = `Svps!${crypto.randomBytes(6).toString("hex")}`;
      const { data: authUser, error: userErr } = await admin.auth.admin.createUser({
        email: row.student_email.toLowerCase(),
        password: tempPassword,
        email_confirm: true,
      });

      if (userErr || !authUser.user) {
        errors.push({ row: i + 1, message: userErr?.message || "Failed to create student user" });
        continue;
      }

      const { data: profile, error: profErr } = await admin
        .from("profiles")
        .insert({
          school_id: auth.schoolId,
          user_id: authUser.user.id,
          role: "student",
          full_name: `${row.first_name} ${row.last_name}`.trim(),
          email: row.student_email.toLowerCase(),
          must_reset_password: true,
          created_by: auth.userId,
        })
        .select("id")
        .single();

      if (profErr || !profile) {
        errors.push({ row: i + 1, message: profErr?.message || "Profile insert failed" });
        continue;
      }

      const { data: student, error: stuErr } = await admin
        .from("students")
        .insert({
          school_id: auth.schoolId,
          profile_id: profile.id,
          admission_no: row.admission_no,
          first_name: row.first_name,
          last_name: row.last_name,
          date_of_birth: row.date_of_birth,
          gender: row.gender,
          created_by: auth.userId,
        })
        .select("id")
        .single();

      if (stuErr || !student) {
        errors.push({ row: i + 1, message: stuErr?.message || "Student insert failed" });
        continue;
      }

      await admin.from("enrollments").insert({
        school_id: auth.schoolId,
        academic_year_id: currentAy.id,
        student_id: student.id,
        class_id: classId,
        section_id: row.section_id,
        roll_no: row.roll_no,
        created_by: auth.userId,
      });

      const { data: guardian } = await admin
        .from("guardians")
        .insert({
          school_id: auth.schoolId,
          full_name: row.guardian_name,
          email: row.guardian_email.toLowerCase(),
          phone_enc: encryptPii(row.guardian_phone),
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
      }

      imported += 1;
    }

    return NextResponse.json({ imported, errors });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Bulk import failed" }, { status: 500 });
  }
}
