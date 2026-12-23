import { z } from "zod";

export const childLeaveSchema = z
  .object({
    student_id: z.string().uuid(),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.string().trim().min(4, "Provide a brief reason").max(400),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  });

export const ptmBookSchema = z.object({
  slot_id: z.string().uuid(),
  student_id: z.string().uuid(),
});

export const consentUpdateSchema = z.object({
  student_id: z.string().uuid(),
  consent_type: z.enum(["dpdp_account", "field_trip", "photo_media", "ai_helper"]),
  granted: z.boolean(),
});

export const createPaymentOrderSchema = z.object({
  invoice_id: z.string().uuid(),
  idempotency_key: z.string().trim().min(8).max(80),
});

export const offlinePaymentSchema = z.object({
  invoice_id: z.string().uuid(),
  amount_paise: z.coerce.number().int().positive(),
  provider: z.enum(["offline_cash", "offline_cheque", "offline_upi"]),
  reference_no: z.string().trim().max(64).optional().default(""),
});

export const createInvoiceBatchSchema = z.object({
  section_id: z.string().uuid(),
  title: z.string().trim().min(3).max(120),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  subtotal_paise: z.coerce.number().int().positive(),
  concession_paise: z.coerce.number().int().min(0).default(0),
});

export const parentThreadSchema = z.object({
  student_id: z.string().uuid(),
  teacher_profile_id: z.string().uuid(),
  subject: z.string().trim().min(2).max(140),
  message: z.string().trim().min(1).max(2000),
});
