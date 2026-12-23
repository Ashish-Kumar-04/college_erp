import { describe, expect, it } from "vitest";
import {
  calculateOverdueFinePaise,
  createEventSchema,
  createExamSchema,
  libraryBookSchema,
  stripPiiFromPrompt,
  transportRouteSchema,
} from "@/lib/validators/operations";

describe("Phase 6 Operations, Fines & Zero-PII AI Helpers", () => {
  it("computes library overdue fines accurately and returns 0 when on time", () => {
    expect(calculateOverdueFinePaise("2026-12-20T10:00:00Z", "2026-12-19T10:00:00Z")).toBe(0);
    expect(calculateOverdueFinePaise("2026-12-20T10:00:00Z", "2026-12-23T10:00:00Z", 500)).toBe(1500);
  });

  it("strips emails, phones, and student admission IDs before optional AI calls", () => {
    const raw =
      "Explain Newton's 2nd law for SVPS-2026-001 (student1@svps.edu.in, +91 9876543210)";
    const cleaned = stripPiiFromPrompt(raw);
    expect(cleaned).not.toContain("student1@svps.edu.in");
    expect(cleaned).not.toContain("9876543210");
    expect(cleaned).not.toContain("SVPS-2026-001");
    expect(cleaned).toContain("[EMAIL_REDACTED]");
    expect(cleaned).toContain("[PHONE_REDACTED]");
    expect(cleaned).toContain("[ID_REDACTED]");
  });

  it("validates exams, library books, transport routes, and events", () => {
    expect(
      createExamSchema.safeParse({
        term_id: "22222222-2222-2222-2222-222222222211",
        name: "Annual Exam",
        exam_type: "final",
        start_date: "2027-03-01",
        end_date: "2027-03-10",
      }).success
    ).toBe(true);

    expect(
      libraryBookSchema.safeParse({
        title: "Concepts of Physics",
        author: "H.C. Verma",
        total_copies: 5,
      }).success
    ).toBe(true);

    expect(
      transportRouteSchema.safeParse({
        route_code: "R-07",
        name: "Green Park Line",
        vehicle_no: "MH-12-XY-1001",
        driver_name: "Suresh",
      }).success
    ).toBe(true);

    expect(
      createEventSchema.safeParse({
        title: "National Science Olympiad",
        event_type: "competition",
        starts_at: "2027-01-20T09:00",
        ends_at: "2027-01-20T12:00",
      }).success
    ).toBe(true);
  });
});
