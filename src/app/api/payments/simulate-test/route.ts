import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { signLocalWebhookPayload } from "@/lib/payments/adapter";

/**
 * Completes a test-mode fee payment by dispatching an HMAC-signed webhook payload
 * through the exact same /api/webhooks/payments handler used in production.
 * Disabled automatically in live production mode when live gateway keys are used.
 */
export async function POST(request: Request) {
  try {
    await requireAuth(["parent", "admin", "accountant", "super_admin"]);

    const isLiveRazorpay =
      process.env.NODE_ENV === "production" &&
      Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith("rzp_live_"));
    if (isLiveRazorpay) {
      return NextResponse.json({ error: "Test simulation disabled in live mode" }, { status: 403 });
    }

    const { orderId } = (await request.json()) as { orderId?: string };
    if (!orderId) {
      return NextResponse.json({ error: "orderId is required" }, { status: 400 });
    }

    const payload = JSON.stringify({
      event: "payment.captured",
      order_id: orderId,
      payment_id: `pay_test_${Date.now()}`,
    });
    const signature = signLocalWebhookPayload(payload);

    const origin = new URL(request.url).origin;
    const webhookRes = await fetch(`${origin}/api/webhooks/payments`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-schoolos-test-signature": signature,
      },
      body: payload,
    });

    const data = await webhookRes.json();
    return NextResponse.json(data, { status: webhookRes.status });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Test simulation failed" }, { status: 500 });
  }
}
