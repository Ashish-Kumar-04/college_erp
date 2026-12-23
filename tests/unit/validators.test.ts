import { describe, expect, it } from "vitest";
import {
  academicYearSchema,
  csvStudentRowSchema,
  detectPeriodClash,
  publicAdmissionSchema,
} from "@/lib/validators/admin";

describe("Admin & Admission Zod Validators", () => {
  it("rejects academic year when end_date <= start_date", () => {
    const res = academicYearSchema.safeParse({
      name: "2026-2027",
      start_date: "2026-04-01",
      end_date: "2026-03-01",
      is_current: true,
    });
    expect(res.success).toBe(false);
  });

  it("requires explicit DPDP parental consent on public admission", () => {
    const res = publicAdmissionSchema.safeParse({
      applicant_name: "Kiran Verma",
      date_of_birth: "2012-06-15",
      guardian_name: "Sunita Verma",
      guardian_email: "sunita@example.com",
      guardian_phone: "+919876543210",
      address: "12 Rose Lane, Pune",
      dpdp_consent: false,
    });
    expect(res.success).toBe(false);
  });

  it("validates bulk CSV student import row strictly", () => {
    const ok = csvStudentRowSchema.safeParse({
      admission_no: "SVPS-2026-099",
      first_name: "Neha",
      last_name: "Gupta",
      date_of_birth: "2011-03-14",
      gender: "female",
      section_id: "44444444-4444-4444-4444-444444444410",
      roll_no: "11",
      student_email: "neha99@svps.edu.in",
      guardian_name: "Alok Gupta",
      guardian_email: "alok@example.com",
      guardian_phone: "+919800011223",
    });
    expect(ok.success).toBe(true);
  });
});

describe("Timetable Clash Detection", () => {
  const existing = [
    {
      id: "p1",
      timetable_id: "tt-10a",
      section_id: "sec-10a",
      day_of_week: 1,
      period_no: 1,
      staff_id: "teacher-1",
      room_code: "Room 204",
      is_break: false,
    },
  ];

  it("flags teacher double-booking in a different section", () => {
    const res = detectPeriodClash(
      {
        timetable_id: "tt-9a",
        section_id: "sec-9a",
        day_of_week: 1,
        period_no: 1,
        staff_id: "teacher-1",
        room_code: "Room 101",
      },
      existing
    );
    expect(res.hasClash).toBe(true);
    expect(res.reasons.some((r) => r.includes("Teacher"))).toBe(true);
  });

  it("flags room double-booking (case-insensitive)", () => {
    const res = detectPeriodClash(
      {
        timetable_id: "tt-9a",
        section_id: "sec-9a",
        day_of_week: 1,
        period_no: 1,
        staff_id: "teacher-2",
        room_code: "room 204",
      },
      existing
    );
    expect(res.hasClash).toBe(true);
    expect(res.reasons.some((r) => r.includes("Room"))).toBe(true);
  });

  it("allows non-overlapping period slots", () => {
    const res = detectPeriodClash(
      {
        timetable_id: "tt-9a",
        section_id: "sec-9a",
        day_of_week: 1,
        period_no: 2,
        staff_id: "teacher-1",
        room_code: "Room 204",
      },
      existing
    );
    expect(res.hasClash).toBe(false);
    expect(res.reasons).toHaveLength(0);
  });
});
