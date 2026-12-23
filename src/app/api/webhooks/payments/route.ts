import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookHmac } from "@/lib/payments/adapter";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature =
      request.headers.get("x-razorpay-signature") ||
      request.headers.get("x-schoolos-test-signature");

    const secret =
      process.env.RAZORPAY_WEBHOOK_SECRET ||
      process.env.STRIPE_WEBHOOK_SECRET ||
      process.env.CRON_SECRET ||
      "local-webhook-test-secret";

    if (!verifyWebhookHmac(rawBody, signature, secret)) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }

    const payload = JSON.parse(rawBody) as {
      event?: string;
      order_id?: string;
      payment_id?: string;
      payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
    };

    const orderId =
      payload.order_id || payload.payload?.payment?.entity?.order_id;
    const providerPaymentId =
      payload.payment_id || payload.payload?.payment?.entity?.id || `pay_${Date.now()}`;

    if (!orderId) {
      return NextResponse.json({ error: "Missing order_id" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: payment, error: pErr } = await admin
      .from("payments")
      .select("id, school_id, invoice_id, student_id, status")
      .eq("provider_order_id", orderId)
      .single();

    if (pErr || !payment) {
      return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
    }

    if (payment.status === "captured") {
      return NextResponse.json({ ok: true, idempotent: true });
    }

    await admin
      .from("payments")
      .update({
        status: "captured",
        provider_payment_id: providerPaymentId,
        paid_at: new Date().toISOString(),
      })
      .eq("id", payment.id);

    const receiptNo = `RCPT-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const verificationHash = crypto
      .createHash("sha256")
      .update(`${payment.id}:${orderId}:${providerPaymentId}`)
      .digest("hex");

    await admin.from("receipts").upsert(
      {
        school_id: payment.school_id,
        payment_id: payment.id,
        invoice_id: payment.invoice_id,
        student_id: payment.student_id,
        receipt_no: receiptNo,
        verification_hash: verificationHash,
      },
      { onConflict: "payment_id" }
    );

    return NextResponse.json({ ok: true, receiptNo });
  } catch {
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
