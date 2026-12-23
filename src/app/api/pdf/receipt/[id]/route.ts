import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { generateFeeReceiptPdf } from "@/lib/pdf/generators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: receiptId } = await context.params;
    const { supabase } = await requireAuth([
      "parent",
      "student",
      "accountant",
      "admin",
      "super_admin",
    ]);

    // RLS on receipts enforces strict parent/student/accountant isolation
    const { data: receipt, error } = await supabase
      .from("receipts")
      .select(
        "id, receipt_no, issued_at, verification_hash, school_id, invoices(invoice_no, title), payments(amount_paise, provider, paid_at), students(first_name, last_name, admission_no), schools(name, code, currency_code)"
      )
      .eq("id", receiptId)
      .is("deleted_at", null)
      .single();

    if (error || !receipt) {
      return NextResponse.json({ error: "Receipt not found or forbidden" }, { status: 404 });
    }

    const inv = receipt.invoices as { invoice_no?: string; title?: string } | null;
    const pay = receipt.payments as { amount_paise?: number; provider?: string; paid_at?: string } | null;
    const stu = receipt.students as { first_name?: string; last_name?: string; admission_no?: string } | null;
    const sch = receipt.schools as { name?: string; code?: string; currency_code?: string } | null;

    const bytes = await generateFeeReceiptPdf({
      schoolName: sch?.name ?? "SchoolOS",
      schoolCode: sch?.code ?? "SVPS",
      receiptNo: receipt.receipt_no,
      invoiceNo: inv?.invoice_no ?? "",
      invoiceTitle: inv?.title ?? "School Fee",
      studentName: `${stu?.first_name ?? ""} ${stu?.last_name ?? ""}`.trim(),
      admissionNo: stu?.admission_no ?? "",
      amountPaise: Number(pay?.amount_paise ?? 0),
      currency: sch?.currency_code ?? "INR",
      provider: pay?.provider ?? "online",
      paidAt: pay?.paid_at ?? receipt.issued_at,
      verificationHash: receipt.verification_hash,
    });

    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${receipt.receipt_no}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Receipt generation failed" }, { status: 500 });
  }
}
