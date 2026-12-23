import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { generateCertificatePdf, generateStudentIdCardPdf } from "@/lib/pdf/generators";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: studentId } = await context.params;
    const { supabase, auth } = await requireAuth();

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "id_card";
    if (!["id_card", "bonafide", "tc"].includes(type)) {
      return NextResponse.json({ error: "Invalid certificate type" }, { status: 400 });
    }

    // Only admins can generate TC/Bonafide; student/parent/admin can download own/child ID card
    if (type !== "id_card" && !["admin", "super_admin"].includes(auth.role)) {
      return NextResponse.json({ error: "Only Admin can issue certificates" }, { status: 403 });
    }

    // RLS on students & enrollments guarantees caller can only fetch authorized student
    const { data: student, error } = await supabase
      .from("students")
      .select("id, school_id, admission_no, first_name, last_name, date_of_birth, blood_group")
      .eq("id", studentId)
      .is("deleted_at", null)
      .single();

    if (error || !student) {
      return NextResponse.json({ error: "Student not found or forbidden" }, { status: 404 });
    }

    const [{ data: school }, { data: enrollment }] = await Promise.all([
      supabase.from("schools").select("name, code").eq("id", student.school_id).single(),
      supabase
        .from("enrollments")
        .select("roll_no, classes(name), sections(name), academic_years(name)")
        .eq("student_id", student.id)
        .eq("status", "active")
        .is("deleted_at", null)
        .maybeSingle(),
    ]);

    const cls = enrollment?.classes as { name?: string } | null;
    const sec = enrollment?.sections as { name?: string } | null;
    const ay = enrollment?.academic_years as { name?: string } | null;

    const payload = {
      schoolName: school?.name || "SchoolOS School",
      schoolCode: school?.code || "SCH",
      studentId: student.id,
      admissionNo: student.admission_no,
      fullName: `${student.first_name} ${student.last_name}`.trim(),
      className: cls?.name || "Unassigned",
      sectionName: sec?.name || "-",
      rollNo: enrollment?.roll_no ?? "-",
      dateOfBirth: student.date_of_birth,
      bloodGroup: student.blood_group,
      academicYear: ay?.name || "2026-2027",
    };

    const bytes =
      type === "id_card"
        ? await generateStudentIdCardPdf(payload)
        : await generateCertificatePdf(type as "bonafide" | "tc", payload);

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${type}_${student.admission_no}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "PDF generation failed" }, { status: 500 });
  }
}
