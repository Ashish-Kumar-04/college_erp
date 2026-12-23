import { z } from "zod";

export const createExamSchema = z
  .object({
    term_id: z.string().uuid(),
    name: z.string().trim().min(2).max(100),
    exam_type: z.enum(["unit_test", "midterm", "final", "practical"]).default("unit_test"),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date must be on or after start date",
    path: ["end_date"],
  });

export const addExamSubjectSchema = z.object({
  exam_id: z.string().uuid(),
  class_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  exam_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  max_marks: z.coerce.number().min(1).max(1000).default(100),
  pass_marks: z.coerce.number().min(0).max(1000).default(33),
});

export const libraryBookSchema = z.object({
  isbn: z.string().trim().max(32).optional().default(""),
  title: z.string().trim().min(2).max(160),
  author: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60).default("General"),
  shelf_code: z.string().trim().max(24).optional().default(""),
  total_copies: z.coerce.number().int().min(1).max(500).default(1),
});

export const issueBookSchema = z.object({
  book_id: z.string().uuid(),
  borrower_profile_id: z.string().uuid(),
  due_days: z.coerce.number().int().min(1).max(90).default(14),
});

export const transportRouteSchema = z.object({
  route_code: z.string().trim().toUpperCase().min(2).max(20),
  name: z.string().trim().min(2).max(100),
  vehicle_no: z.string().trim().min(3).max(32),
  driver_name: z.string().trim().min(2).max(80),
  driver_phone: z.string().trim().max(20).optional().default(""),
  capacity: z.coerce.number().int().min(5).max(100).default(40),
});

export const transportStopSchema = z.object({
  route_id: z.string().uuid(),
  stop_order: z.coerce.number().int().min(1).max(50),
  stop_name: z.string().trim().min(2).max(100),
  morning_eta: z.string().regex(/^\d{2}:\d{2}$/),
  afternoon_eta: z.string().regex(/^\d{2}:\d{2}$/),
});

export const transportAssignSchema = z.object({
  student_id: z.string().uuid(),
  route_id: z.string().uuid(),
  stop_id: z.string().uuid(),
});

export const publishNoticeSchema = z.object({
  title: z.string().trim().min(2).max(160),
  body: z.string().trim().min(2).max(4000),
  category: z.enum(["general", "academic", "exam", "fee", "event", "holiday", "urgent", "career"]).default("general"),
  is_pinned: z.boolean().default(false),
  target_role: z.string().optional().default(""),
});

export const createEventSchema = z
  .object({
    title: z.string().trim().min(2).max(160),
    description: z.string().trim().max(2000).default(""),
    event_type: z.enum(["school", "club", "competition", "holiday", "ptm", "scholarship"]).default("school"),
    starts_at: z.string().min(10),
    ends_at: z.string().min(10),
    location: z.string().trim().max(120).optional().default(""),
    is_club: z.boolean().default(false),
  })
  .refine((d) => d.ends_at >= d.starts_at, {
    message: "End time must be after start time",
    path: ["ends_at"],
  });

export const updateSchoolSettingsSchema = z.object({
  tagline: z.string().trim().max(160),
  school_hours_start: z.string().regex(/^\d{2}:\d{2}$/),
  school_hours_end: z.string().regex(/^\d{2}:\d{2}$/),
  messaging_window_only: z.boolean(),
  ai_enabled: z.boolean(),
});

export function calculateOverdueFinePaise(
  dueAtIso: string,
  returnedAtIso: string,
  dailyFinePaise = 500
): number {
  const dueMs = new Date(dueAtIso).getTime();
  const retMs = new Date(returnedAtIso).getTime();
  if (Number.isNaN(dueMs) || Number.isNaN(retMs) || retMs <= dueMs) return 0;
  const overdueDays = Math.ceil((retMs - dueMs) / 86400_000);
  return Math.max(0, overdueDays * dailyFinePaise);
}

export function stripPiiFromPrompt(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[EMAIL_REDACTED]")
    .replace(/\+?\d[\d\s-]{7,15}\d/g, "[PHONE_REDACTED]")
    .replace(/\bSVPS-\d{4}-\d{2,6}\b/gi, "[ID_REDACTED]")
    .trim();
}
