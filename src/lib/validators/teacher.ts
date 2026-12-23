import { z } from "zod";

export const attendanceBatchSchema = z.object({
  section_id: z.string().uuid(),
  attendance_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  period_id: z.string().uuid().nullable().optional(),
  client_temp_id: z.string().min(8).max(80).optional(),
  synced_from_offline: z.boolean().default(false),
  entries: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        status: z.enum(["present", "absent", "late", "excused"]),
        remarks: z.string().trim().max(200).optional(),
      })
    )
    .min(1)
    .max(150),
});

export const createAssignmentSchema = z.object({
  section_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  title: z.string().trim().min(2, "Title is required").max(160),
  description: z.string().trim().max(4000).default(""),
  due_at: z.string().min(10),
  max_marks: z.coerce.number().min(0).max(500).default(20),
  attachment_file_ids: z.array(z.string().uuid()).max(5).default([]),
});

export const gradeSubmissionSchema = z.object({
  submission_id: z.string().uuid(),
  marks_obtained: z.coerce.number().min(0).max(500),
  feedback: z.string().trim().max(1000).default(""),
});

export const marksBatchSchema = z.object({
  exam_subject_id: z.string().uuid(),
  section_id: z.string().uuid(),
  submit_final: z.boolean().default(false),
  entries: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        marks_obtained: z.coerce.number().min(0).max(1000).nullable(),
        is_absent: z.boolean().default(false),
        remarks: z.string().trim().max(200).optional().default(""),
      })
    )
    .min(1)
    .max(150),
});

export const lessonPlanSchema = z.object({
  class_subject_id: z.string().uuid(),
  section_id: z.string().uuid().nullable().optional(),
  unit_title: z.string().trim().min(2).max(160),
  planned_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["planned", "in_progress", "completed"]).default("planned"),
  notes: z.string().trim().max(500).optional().default(""),
});

export const studyMaterialSchema = z.object({
  class_id: z.string().uuid(),
  subject_id: z.string().uuid(),
  section_id: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).default(""),
  material_type: z.enum(["notes", "video_link", "prev_paper", "syllabus"]).default("notes"),
  external_url: z.string().url().optional().or(z.literal("")),
  file_id: z.string().uuid().nullable().optional(),
  unit_name: z.string().trim().max(80).optional().default(""),
});

export const studentRemarkSchema = z.object({
  student_id: z.string().uuid(),
  category: z.enum(["praise", "effort", "conduct", "improvement"]).default("praise"),
  is_positive: z.boolean().default(true),
  remark: z.string().trim().min(3, "Remark must be at least 3 characters").max(500),
  visible_to_parent: z.boolean().default(true),
  visible_to_student: z.boolean().default(true),
});

export const teacherLeaveSchema = z
  .object({
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reason: z.string().trim().min(4, "Provide a brief reason").max(400),
  })
  .refine((d) => d.end_date >= d.start_date, {
    message: "End date cannot be earlier than start date",
    path: ["end_date"],
  });

export const ptmSlotSchema = z
  .object({
    slot_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    start_time: z.string().regex(/^\d{2}:\d{2}$/),
    end_time: z.string().regex(/^\d{2}:\d{2}$/),
    location_or_link: z.string().trim().min(2).max(160).default("Classroom"),
  })
  .refine((d) => d.end_time > d.start_time, {
    message: "End time must be after start time",
    path: ["end_time"],
  });

export const sendMessageSchema = z.object({
  thread_id: z.string().uuid(),
  body: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export interface GradeBand {
  min_pct: number;
  max_pct: number;
  grade_letter: string;
}

export function computeGradeLetter(
  obtained: number | null,
  maxMarks: number,
  isAbsent: boolean,
  scale: GradeBand[]
): string | null {
  if (isAbsent) return "AB";
  if (obtained === null || maxMarks <= 0) return null;
  const pct = Math.min(100, Math.max(0, (obtained / maxMarks) * 100));
  const match = scale.find((b) => pct >= Number(b.min_pct) && pct <= Number(b.max_pct));
  return match?.grade_letter ?? null;
}

export function isWithinSchoolHours(
  nowMinutes: number,
  startHHMM = "08:00",
  endHHMM = "16:00"
): boolean {
  const [sh, sm] = startHHMM.split(":").map(Number);
  const [eh, em] = endHHMM.split(":").map(Number);
  if (Number.isNaN(sh) || Number.isNaN(eh)) return true;
  const startMin = sh * 60 + (sm || 0);
  const endMin = eh * 60 + (em || 0);
  return nowMinutes >= startMin && nowMinutes <= endMin;
}
