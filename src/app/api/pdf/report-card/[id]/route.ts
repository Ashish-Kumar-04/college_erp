import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { generateReportCardPdf } from "@/lib/pdf/generators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: reportCardId } = await context.params;
    const { supabase } = await requireAuth();

    // RLS on report_cards ensures only admin/class_teacher or published student/parent can read
    const { data: rc, error } = await supabase
      .from("report_cards")
      .select(
        "id, exam_id, student_id, total_marks, max_total, percentage, overall_grade, class_teacher_remark, verification_hash, school_id, exams(name), students(first_name, last_name, admission_no), sections(name, classes(name)), schools(name, code)"
      )
      .eq("id", reportCardId)
      .is("deleted_at", null)
      .single();

    if (error || !rc) {
      return NextResponse.json({ error: "Report card not found or not published yet" }, { status: 404 });
    }

    const { data: marks } = await supabase
      .from("marks")
      .select("marks_obtained, is_absent, grade_letter, exam_subjects!inner(exam_id, max_marks, subjects(name))")
      .eq("student_id", rc.student_id)
      .eq("exam_subjects.exam_id", rc.exam_id)
      .is("deleted_at", null);

    const ex = rc.exams as { name?: string } | null;
    const stu = rc.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
    const sec = rc.sections as { name?: string; classes?: { name?: string } } | null;
    const sch = rc.schools as { name?: string; code?: string } | null;

    const bytes = await generateReportCardPdf({
      schoolName: sch?.name ?? "SchoolOS",
      schoolCode: sch?.code ?? "SVPS",
      examName: ex?.name ?? "Exam",
      studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
      admissionNo: stu?.admission_no ?? "",
      classSection: `${sec?.classes?.name ?? ""} - ${sec?.name ?? ""}`,
      subjects: (marks ?? []).map((m) => {
        const es = m.exam_subjects as { max_marks?: number; subjects?: { name?: string } } | null;
        return {
          name: es?.subjects?.name ?? "Subject",
          obtained: Number(m.marks_obtained ?? 0),
          max: Number(es?.max_marks ?? 100),
          grade: m.grade_letter ?? "-",
          isAbsent: m.is_absent,
        };
      }),
      totalObtained: Number(rc.total_marks),
      maxTotal: Number(rc.max_total),
      percentage: Number(rc.percentage),
      overallGrade: rc.overall_grade ?? "-",
      remark: rc.class_teacher_remark,
      verificationHash: rc.verification_hash ?? rc.id,
    });

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="report_${stu?.admission_no ?? rc.id}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Report card generation failed" }, { status: 500 });
  }
}
