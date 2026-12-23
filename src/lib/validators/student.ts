import { z } from "zod";

export const ALLOWED_REACTION_EMOJIS = ["🔥", "👏", "❤️", "🎉"] as const;

export const noticeReactionSchema = z.object({
  notice_id: z.string().uuid(),
  emoji: z.enum(ALLOWED_REACTION_EMOJIS),
});

export const submitHomeworkSchema = z.object({
  assignment_id: z.string().uuid(),
  note: z.string().trim().max(500).optional().default(""),
  file_ids: z.array(z.string().uuid()).min(1, "Attach at least one photo or PDF").max(5),
});

export const wellbeingCheckinSchema = z.object({
  mood_score: z.coerce.number().int().min(1).max(5),
  mood_tag: z.string().trim().max(40).optional().default(""),
  note: z.string().trim().max(600).optional().default(""),
  is_anonymous: z.boolean().default(false),
});

export const counsellorRequestSchema = z.object({
  urgency: z.enum(["normal", "soon", "urgent"]).default("normal"),
  topic: z.string().trim().min(3, "Topic is required").max(120),
  preferred_slot: z.string().trim().max(80).optional().default(""),
  message: z.string().trim().min(5, "Please share a brief note").max(1500),
});

export const studentDoubtThreadSchema = z.object({
  teacher_profile_id: z.string().uuid(),
  subject: z.string().trim().min(2).max(140),
  question: z.string().trim().min(3).max(2000),
});

export const studentPrefsSchema = z.object({
  leaderboard_opt_in: z.boolean(),
  accent_color: z.enum(["indigo", "emerald", "rose", "amber", "cyan"]),
  theme: z.enum(["dark", "light"]),
});

export interface XpLevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
}

export function computeXpLevel(xp: number): XpLevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const perLevel = 250;
  const level = Math.floor(safeXp / perLevel) + 1;
  const currentLevelXp = safeXp % perLevel;
  const progressPct = Math.round((currentLevelXp / perLevel) * 100);
  return {
    level,
    currentLevelXp,
    nextLevelXp: perLevel,
    progressPct,
  };
}
