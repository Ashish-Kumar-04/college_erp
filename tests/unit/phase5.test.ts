import { describe, expect, it } from "vitest";
import { signLocalWebhookPayload, verifyWebhookHmac } from "@/lib/payments/adapter";
import {
  childLeaveSchema,
  consentUpdateSchema,
  createInvoiceBatchSchema,
  createPaymentOrderSchema,
  offlinePaymentSchema,
  ptmBookSchema,
} from "@/lib/validators/parent";

describe("Phase 5 Payments, Webhook HMAC & Parent Validators", () => {
  it("verifies HMAC-SHA256 webhook signatures timing-safely and rejects tampering", () => {
    const body = JSON.stringify({ event: "payment.captured", order_id: "order_test_123" });
    const secret = process.env.CRON_SECRET || "local-webhook-test-secret";
    const sig = signLocalWebhookPayload(body);

    expect(verifyWebhookHmac(body, sig, secret)).toBe(true);
    expect(verifyWebhookHmac(body + "tamper", sig, secret)).toBe(false);
    expect(verifyWebhookHmac(body, "invalid-sig", secret)).toBe(false);
  });

  it("validates parent leave, PTM booking, and consent schemas", () => {
    expect(
      childLeaveSchema.safeParse({
        student_id: "d2000000-0000-0000-0000-000000000001",
        start_date: "2026-12-25",
        end_date: "2026-12-24",
        reason: "Family trip",
      }).success
    ).toBe(false);

    expect(
      ptmBookSchema.safeParse({
        slot_id: "11111111-1111-1111-1111-111111111111",
        student_id: "d2000000-0000-0000-0000-000000000001",
      }).success
    ).toBe(true);

    expect(
      consentUpdateSchema.safeParse({
        student_id: "d2000000-0000-0000-0000-000000000001",
        consent_type: "field_trip",
        granted: true,
      }).success
    ).toBe(true);
  });

  it("validates payment orders, offline payments, and invoice batch payloads", () => {
    expect(
      createPaymentOrderSchema.safeParse({
        invoice_id: "99999999-9999-9999-9999-999999999921",
        idempotency_key: "pay_order_idem_001",
      }).success
    ).toBe(true);

    expect(
      offlinePaymentSchema.safeParse({
        invoice_id: "99999999-9999-9999-9999-999999999921",
        amount_paise: 1850000,
        provider: "offline_cash",
      }).success
    ).toBe(true);

    expect(
      createInvoiceBatchSchema.safeParse({
        section_id: "44444444-4444-4444-4444-444444444410",
        title: "Term 3 Fee",
        due_date: "2027-01-15",
        subtotal_paise: 1850000,
        concession_paise: 0,
      }).success
    ).toBe(true);
  });
});
