import { describe, expect, it } from "vitest";
import {
  attendanceBatchSchema,
  computeGradeLetter,
  isWithinSchoolHours,
  marksBatchSchema,
  ptmSlotSchema,
  studentRemarkSchema,
} from "@/lib/validators/teacher";

describe("Teacher Panel Validators & Helpers", () => {
  it("validates offline-capable attendance batch payload", () => {
    const ok = attendanceBatchSchema.safeParse({
      section_id: "44444444-4444-4444-4444-444444444410",
      attendance_date: "2026-12-22",
      period_id: null,
      client_temp_id: "offline-batch-001",
      synced_from_offline: true,
      entries: [
        { student_id: "d2000000-0000-0000-0000-000000000001", status: "present" },
        { student_id: "d2000000-0000-0000-0000-000000000002", status: "absent" },
      ],
    });
    expect(ok.success).toBe(true);

    const bad = attendanceBatchSchema.safeParse({
      section_id: "not-a-uuid",
      attendance_date: "22-12-2026",
      entries: [],
    });
    expect(bad.success).toBe(false);
  });

  it("computes grade letters accurately including absent state", () => {
    const scale = [
      { min_pct: 91, max_pct: 100, grade_letter: "A1" },
      { min_pct: 81, max_pct: 90.99, grade_letter: "A2" },
      { min_pct: 33, max_pct: 80.99, grade_letter: "B1" },
      { min_pct: 0, max_pct: 32.99, grade_letter: "E" },
    ];
    expect(computeGradeLetter(95, 100, false, scale)).toBe("A1");
    expect(computeGradeLetter(42, 50, false, scale)).toBe("A2");
    expect(computeGradeLetter(10, 100, false, scale)).toBe("E");
    expect(computeGradeLetter(null, 100, true, scale)).toBe("AB");
    expect(computeGradeLetter(null, 100, false, scale)).toBeNull();
  });

  it("enforces school-hours messaging window cleanly", () => {
    expect(isWithinSchoolHours(9 * 60 + 30, "08:00", "16:00")).toBe(true);
    expect(isWithinSchoolHours(8 * 60, "08:00", "16:00")).toBe(true);
    expect(isWithinSchoolHours(16 * 60, "08:00", "16:00")).toBe(true);
    expect(isWithinSchoolHours(21 * 60 + 15, "08:00", "16:00")).toBe(false);
    expect(isWithinSchoolHours(6 * 60 + 45, "08:00", "16:00")).toBe(false);
  });

  it("rejects PTM slot when end_time <= start_time and validates remarks & marks", () => {
    expect(
      ptmSlotSchema.safeParse({
        slot_date: "2026-12-26",
        start_time: "14:00",
        end_time: "13:30",
        location_or_link: "Room 204",
      }).success
    ).toBe(false);

    expect(
      studentRemarkSchema.safeParse({
        student_id: "d2000000-0000-0000-0000-000000000001",
        category: "praise",
        is_positive: true,
        remark: "Consistent curiosity and helpful peer collaboration",
      }).success
    ).toBe(true);

    expect(
      marksBatchSchema.safeParse({
        exam_subject_id: "77777777-7777-7777-7777-777777777711",
        section_id: "44444444-4444-4444-4444-444444444410",
        submit_final: false,
        entries: [
          { student_id: "d2000000-0000-0000-0000-000000000001", marks_obtained: 94, is_absent: false },
        ],
      }).success
    ).toBe(true);
  });
});
