import "server-only";
import crypto from "crypto";

export type ActivePaymentProvider = "razorpay" | "stripe";

export function getPaymentProvider(): ActivePaymentProvider {
  return process.env.PAYMENT_PROVIDER === "stripe" ? "stripe" : "razorpay";
}

export async function createGatewayOrder(params: {
  amountPaise: number;
  currency: string;
  receiptRef: string;
  idempotencyKey: string;
}): Promise<{ provider: ActivePaymentProvider; orderId: string; testMode: boolean }> {
  const provider = getPaymentProvider();

  if (provider === "razorpay" && process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    const auth = Buffer.from(
      `${process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
    ).toString("base64");
    const res = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: params.amountPaise,
        currency: params.currency,
        receipt: params.receiptRef,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { id: string };
      return {
        provider: "razorpay",
        orderId: data.id,
        testMode: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID.startsWith("rzp_test_"),
      };
    }
  }

  // Deterministic local/test order ID when gateway keys are not configured
  return {
    provider,
    orderId: `order_test_${crypto.createHash("sha256").update(params.idempotencyKey).digest("hex").slice(0, 14)}`,
    testMode: true,
  };
}

export function verifyWebhookHmac(
  rawBody: string,
  signature: string | null,
  secret: string
): boolean {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function signLocalWebhookPayload(rawBody: string): string {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.CRON_SECRET || "local-webhook-test-secret";
  return crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
}
