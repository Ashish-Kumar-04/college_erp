import { describe, expect, it } from "vitest";
import {
  computeXpLevel,
  counsellorRequestSchema,
  noticeReactionSchema,
  submitHomeworkSchema,
  wellbeingCheckinSchema,
} from "@/lib/validators/student";

describe("Student Panel Validators & XP Engine", () => {
  it("computes XP levels and progress percentage cleanly", () => {
    expect(computeXpLevel(0)).toEqual({
      level: 1,
      currentLevelXp: 0,
      nextLevelXp: 250,
      progressPct: 0,
    });
    expect(computeXpLevel(1240)).toEqual({
      level: 5,
      currentLevelXp: 240,
      nextLevelXp: 250,
      progressPct: 96,
    });
  });

  it("restricts notice reactions to safe emoji allow-list", () => {
    expect(
      noticeReactionSchema.safeParse({
        notice_id: "dddddddd-1111-1111-1111-111111111101",
        emoji: "🔥",
      }).success
    ).toBe(true);
    expect(
      noticeReactionSchema.safeParse({
        notice_id: "dddddddd-1111-1111-1111-111111111101",
        emoji: "<script>",
      }).success
    ).toBe(false);
  });

  it("validates homework submission attachments and wellbeing/counsellor forms", () => {
    expect(
      submitHomeworkSchema.safeParse({
        assignment_id: "88888888-8888-8888-8888-888888888810",
        note: "Attached scan",
        file_ids: ["11111111-1111-1111-1111-111111111111"],
      }).success
    ).toBe(true);

    expect(
      wellbeingCheckinSchema.safeParse({ mood_score: 6 }).success
    ).toBe(false);

    expect(
      counsellorRequestSchema.safeParse({
        urgency: "soon",
        topic: "Exam stress",
        message: "Feeling overwhelmed before finals",
      }).success
    ).toBe(true);
  });
});
