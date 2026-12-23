import { z } from "zod";

export const academicYearSchema = z
  .object({
    name: z.string().trim().min(4).max(32),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    is_current: z.boolean().default(false),
  })
  .refine((d) => d.end_date > d.start_date, {
    message: "End date must be after start date",
    path: ["end_date"],
  });

export const termSchema = z
  .object({
    academic_year_id: z.string().uuid(),
    name: z.string().trim().min(2).max(40),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    weightage_pct: z.coerce.number().min(1).max(100),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "Term end date cannot precede start date",
    path: ["end_date"],
  });

export const classSchema = z.object({
  academic_year_id: z.string().uuid(),
  name: z.string().trim().min(1).max(40),
  grade_level: z.coerce.number().int().min(-2).max(12),
  sort_order: z.coerce.number().int().min(1).max(50).default(1),
});

export const sectionSchema = z.object({
  class_id: z.string().uuid(),
  name: z.string().trim().min(1).max(16),
  room_code: z.string().trim().max(24).optional().or(z.literal("")),
  capacity: z.coerce.number().int().min(1).max(120).default(40),
  class_teacher_id: z.string().uuid().optional().or(z.literal("")),
});

export const subjectSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{2,16}$/, "Use 2-16 uppercase letters/digits"),
  name: z.string().trim().min(2).max(64),
  is_elective: z.boolean().default(false),
  color_token: z.enum(["indigo", "emerald", "rose", "amber", "cyan"]).default("indigo"),
});

export const teacherAssignmentSchema = z.object({
  academic_year_id: z.string().uuid(),
  section_id: z.string().uuid(),
  subject_id: z.string().uuid().nullable().optional(),
  staff_id: z.string().uuid(),
  is_class_teacher: z.boolean().default(false),
});

export const publicAdmissionSchema = z.object({
  school_code: z.string().trim().toUpperCase().default("SVPS"),
  applicant_name: z.string().trim().min(2, "Student name is required").max(100),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid YYYY-MM-DD DOB required"),
  gender: z.enum(["female", "male", "non_binary", "prefer_not_to_say"]).default("prefer_not_to_say"),
  applying_for_class_id: z.string().uuid().optional().or(z.literal("")),
  guardian_name: z.string().trim().min(2, "Parent/guardian name is required").max(100),
  guardian_email: z.string().trim().email("Valid parent email is required"),
  guardian_phone: z.string().trim().min(8).max(20),
  address: z.string().trim().min(5).max(300),
  previous_school: z.string().trim().max(120).optional().or(z.literal("")),
  dpdp_consent: z.literal(true, {
    errorMap: () => ({ message: "Parental data consent is required under DPDP/COPPA" }),
  }),
  turnstile_token: z.string().optional().default(""),
});

export const reviewAdmissionSchema = z.object({
  admission_id: z.string().uuid(),
  decision: z.enum(["approve", "reject"]),
  section_id: z.string().uuid().optional(),
  review_notes: z.string().trim().max(500).optional(),
});

export const csvStudentRowSchema = z.object({
  admission_no: z.string().trim().min(2).max(32),
  first_name: z.string().trim().min(1).max(60),
  last_name: z.string().trim().max(60).default(""),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(["female", "male", "non_binary", "prefer_not_to_say"]).default("prefer_not_to_say"),
  section_id: z.string().uuid(),
  roll_no: z.coerce.number().int().min(1).max(200),
  student_email: z.string().trim().email(),
  guardian_name: z.string().trim().min(2).max(100),
  guardian_email: z.string().trim().email(),
  guardian_phone: z.string().trim().min(7).max(20).optional().default(""),
});

export const createStaffSchema = z.object({
  full_name: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  role: z.enum([
    "admin",
    "class_teacher",
    "teacher",
    "accountant",
    "librarian",
    "transport_manager",
    "counsellor",
  ]),
  employee_code: z.string().trim().min(2).max(24),
  designation: z.string().trim().min(2).max(64),
  department: z.string().trim().min(2).max(64).default("Academics"),
  phone: z.string().trim().max(20).optional().default(""),
});

export const leaveReviewSchema = z.object({
  leave_id: z.string().uuid(),
  status: z.enum(["approved", "rejected"]),
  review_note: z.string().trim().max(300).optional().default(""),
});

export const periodSchema = z
  .object({
    academic_year_id: z.string().uuid(),
    timetable_id: z.string().uuid(),
    section_id: z.string().uuid(),
    day_of_week: z.coerce.number().int().min(1).max(7),
    period_no: z.coerce.number().int().min(1).max(12),
    start_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    end_time: z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/),
    subject_id: z.string().uuid().nullable().optional(),
    staff_id: z.string().uuid().nullable().optional(),
    room_code: z.string().trim().max(24).nullable().optional(),
    is_break: z.boolean().default(false),
  })
  .refine((d) => d.end_time > d.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

export interface PeriodSlot {
  id?: string;
  timetable_id: string;
  section_id: string;
  day_of_week: number;
  period_no: number;
  staff_id?: string | null;
  room_code?: string | null;
  is_break?: boolean;
}

export interface ClashResult {
  hasClash: boolean;
  reasons: string[];
}

export function detectPeriodClash(candidate: PeriodSlot, existing: PeriodSlot[]): ClashResult {
  const reasons: string[] = [];

  for (const p of existing) {
    if (candidate.id && p.id === candidate.id) continue;
    if (p.day_of_week !== candidate.day_of_week || p.period_no !== candidate.period_no) continue;

    if (p.timetable_id === candidate.timetable_id) {
      reasons.push(`Section already has a slot assigned for Day ${candidate.day_of_week}, Period ${candidate.period_no}.`);
    }
    if (candidate.staff_id && p.staff_id && p.staff_id === candidate.staff_id) {
      reasons.push(`Teacher is already scheduled in another class for Day ${candidate.day_of_week}, Period ${candidate.period_no}.`);
    }
    if (
      !candidate.is_break &&
      !p.is_break &&
      candidate.room_code &&
      p.room_code &&
      candidate.room_code.trim().toLowerCase() === p.room_code.trim().toLowerCase()
    ) {
      reasons.push(`Room "${candidate.room_code}" is already occupied in Day ${candidate.day_of_week}, Period ${candidate.period_no}.`);
    }
  }

  return { hasClash: reasons.length > 0, reasons: Array.from(new Set(reasons)) };
}
