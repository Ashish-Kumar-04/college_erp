import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPaymentOrderSchema } from "@/lib/validators/parent";
import { createGatewayOrder } from "@/lib/payments/adapter";

export async function POST(request: Request) {
  try {
    const { supabase, auth } = await requireAuth(["parent", "admin", "accountant", "super_admin"]);
    const body = await request.json();
    const parsed = createPaymentOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid request" }, { status: 400 });
    }

    // Read invoice via caller's RLS-enforced client -> blocks paying another child's invoice
    const { data: invoice, error: invErr } = await supabase
      .from("invoices")
      .select("id, school_id, student_id, invoice_no, total_paise, paid_paise, status")
      .eq("id", parsed.data.invoice_id)
      .is("deleted_at", null)
      .single();

    if (invErr || !invoice) {
      return NextResponse.json({ error: "Invoice not found or forbidden" }, { status: 404 });
    }

    const balancePaise = Math.max(0, Number(invoice.total_paise) - Number(invoice.paid_paise));
    if (balancePaise <= 0 || invoice.status === "paid" || invoice.status === "void") {
      return NextResponse.json({ error: "Invoice has no payable balance" }, { status: 400 });
    }

    const admin = createAdminClient();
    // Idempotency check
    const { data: existingPay } = await admin
      .from("payments")
      .select("id, provider, provider_order_id, amount_paise, status")
      .eq("school_id", auth.schoolId)
      .eq("idempotency_key", parsed.data.idempotency_key)
      .maybeSingle();

    if (existingPay) {
      return NextResponse.json({
        paymentId: existingPay.id,
        orderId: existingPay.provider_order_id,
        provider: existingPay.provider,
        amountPaise: existingPay.amount_paise,
        status: existingPay.status,
        testMode: true,
      });
    }

    const order = await createGatewayOrder({
      amountPaise: balancePaise,
      currency: "INR",
      receiptRef: invoice.invoice_no,
      idempotencyKey: parsed.data.idempotency_key,
    });

    const { data: payment, error: payErr } = await admin
      .from("payments")
      .insert({
        school_id: invoice.school_id,
        invoice_id: invoice.id,
        student_id: invoice.student_id,
        amount_paise: balancePaise,
        provider: order.provider,
        provider_order_id: order.orderId,
        idempotency_key: parsed.data.idempotency_key,
        status: "initiated",
        recorded_by: auth.profileId,
        created_by: auth.userId,
      })
      .select("id")
      .single();

    if (payErr || !payment) {
      return NextResponse.json({ error: "Could not initialize payment" }, { status: 500 });
    }

    return NextResponse.json({
      paymentId: payment.id,
      orderId: order.orderId,
      provider: order.provider,
      amountPaise: balancePaise,
      testMode: order.testMode,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Order creation failed" }, { status: 500 });
  }
}
