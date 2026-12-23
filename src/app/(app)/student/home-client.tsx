"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Flame,
  Zap,
  Clock,
  NotebookPen,
  Calendar,
  Sparkles,
  ArrowUpRight,
  IdCard,
  HeartHandshake,
} from "lucide-react";
import { ALLOWED_REACTION_EMOJIS, computeXpLevel } from "@/lib/validators/student";
import { reactToNoticeAction, submitWellbeingCheckinAction } from "./actions";
import { formatShortDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const MOODS = [
  { score: 5, emoji: "🔥", label: "Thriving" },
  { score: 4, emoji: "😊", label: "Good" },
  { score: 3, emoji: "😐", label: "Okay" },
  { score: 2, emoji: "😔", label: "Low" },
  { score: 1, emoji: "😫", label: "Stressed" },
];

interface Props {
  firstName: string;
  sectionLabel: string;
  xpPoints: number;
  currentStreak: number;
  todayPeriods: Array<{
    id: string;
    period_no: number;
    start_time: string;
    end_time: string;
    room_code: string | null;
    subject: string;
    teacher: string;
  }>;
  dueHomework: Array<{
    id: string;
    title: string;
    due_at: string;
    subjectName: string;
  }>;
  notices: Array<{
    id: string;
    title: string;
    body: string;
    category: string;
    is_pinned: boolean;
    reaction_counts: Record<string, number>;
  }>;
  nextExam: { id: string; name: string; start_date: string; exam_type: string } | null;
  remarks: Array<{ id: string; category: string; is_positive: boolean; remark: string }>;
}

export function StudentHomeClient({
  firstName,
  sectionLabel,
  xpPoints,
  currentStreak,
  todayPeriods,
  dueHomework,
  notices,
  nextExam,
  remarks,
}: Props) {
  const level = computeXpLevel(xpPoints);
  const [noticeReactions, setNoticeReactions] = useState<Record<string, Record<string, number>>>(() =>
    Object.fromEntries(notices.map((n) => [n.id, n.reaction_counts]))
  );
  const [moodLogged, setMoodLogged] = useState<number | null>(null);

  const daysUntilExam = nextExam
    ? Math.max(0, Math.ceil((new Date(nextExam.start_date).getTime() - Date.now()) / 86400_000))
    : null;

  async function handleReact(noticeId: string, emoji: (typeof ALLOWED_REACTION_EMOJIS)[number]) {
    // Optimistic UI update
    const curr = noticeReactions[noticeId] ?? {};
    setNoticeReactions({
      ...noticeReactions,
      [noticeId]: { ...curr, [emoji]: (curr[emoji] ?? 0) + 1 },
    });
    const res = await reactToNoticeAction({ notice_id: noticeId, emoji });
    if (!res.ok) {
      setNoticeReactions({ ...noticeReactions, [noticeId]: curr });
      toast.error(res.message);
    }
  }

  async function handleMood(score: number, label: string) {
    setMoodLogged(score);
    const res = await submitWellbeingCheckinAction({
      mood_score: score,
      mood_tag: label.toLowerCase(),
      is_anonymous: false,
    });
    if (res.ok) toast.success("Private mood logged — only you & counsellor can see this");
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">Hey, {firstName} 👋</h2>
            <Badge variant="default">Level {level.level}</Badge>
          </div>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {sectionLabel} • Stay on top of today&apos;s classes, homework & campus vibe
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/student/homework"
            prefetch={true}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_0_16px_var(--accent-glow)] hover:brightness-110 transition-all"
          >
            <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" /> Homework ({dueHomework.length})
          </Link>
          <Link
            href="/student/hub"
            prefetch={true}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-medium hover:border-[var(--accent-primary)] transition-colors"
          >
            <IdCard className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" /> Digital ID
          </Link>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Streak Tile */}
        <motion.div
          whileTap={{ scale: 0.98 }}
          className="bento-card p-4 flex flex-col justify-between bg-gradient-to-br from-amber-500/10 to-transparent"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--text-secondary)]">Attendance Streak</span>
            <Flame className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-3">
            <p className="text-2xl md:text-3xl font-bold font-mono-num">{currentStreak} days</p>
            <Link href="/student/schedule" className="text-[11px] text-amber-400 hover:underline">
              View heatmap →
            </Link>
          </div>
        </motion.div>

        {/* XP Level Tile */}
        <motion.div
          whileTap={{ scale: 0.98 }}
          className="bento-card p-4 flex flex-col justify-between bg-gradient-to-br from-[var(--accent-glow)] to-transparent"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs text-[var(--text-secondary)]">Level {level.level}</span>
            <Zap className="h-4 w-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-3 space-y-1.5">
            <p className="text-2xl md:text-3xl font-bold font-mono-num">{xpPoints} XP</p>
            <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                style={{ width: `${level.progressPct}%` }}
              />
            </div>
          </div>
        </motion.div>

        {/* Next Class Card (Span 2 on mobile & desktop) */}
        <div className="bento-card p-4 col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-primary)]">
              <Clock className="h-3.5 w-3.5" /> TODAY&apos;S LINEUP
            </span>
            <Link href="/student/schedule" className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1">
              Full schedule <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {todayPeriods.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] mt-3">
              No periods scheduled today — catch up on notes or take a breather!
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {todayPeriods.slice(0, 2).map((p) => (
                <div
                  key={p.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{p.subject}</span>
                    <Badge variant="neutral">P{p.period_no}</Badge>
                  </div>
                  <p className="text-[var(--text-muted)] font-mono-num mt-0.5">
                    {p.start_time.slice(0, 5)} • {p.room_code || "Room"} • {p.teacher}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Homework Due Card */}
        <div className="bento-card p-4 col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <NotebookPen className="h-4 w-4 text-emerald-400" /> Homework Due ({dueHomework.length})
            </span>
            <Link href="/student/homework" className="text-xs text-[var(--accent-primary)] hover:underline">
              Camera Submit →
            </Link>
          </div>
          {dueHomework.length === 0 ? (
            <p className="text-xs text-emerald-400 py-2">All caught up! Zero pending homework 🎉</p>
          ) : (
            <div className="space-y-2">
              {dueHomework.slice(0, 3).map((hw) => (
                <Link
                  key={hw.id}
                  href="/student/homework"
                  className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs hover:border-[var(--accent-primary)]"
                >
                  <div>
                    <p className="font-semibold text-sm">{hw.title}</p>
                    <p className="text-[var(--text-muted)]">{hw.subjectName}</p>
                  </div>
                  <Badge variant="warning">{formatShortDate(hw.due_at)}</Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Exam Countdown + Private Mood Check-in */}
        <div className="bento-card p-4 col-span-2 lg:col-span-1 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-cyan-400" /> Next Exam
            </span>
            {daysUntilExam !== null && <Badge variant="default">{daysUntilExam}d left</Badge>}
          </div>
          {nextExam ? (
            <div>
              <p className="text-sm font-semibold">{nextExam.name}</p>
              <p className="text-xs text-[var(--text-muted)] font-mono-num">Starts {nextExam.start_date}</p>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">No upcoming exams announced.</p>
          )}
          <Link href="/student/academics" className="text-xs text-[var(--accent-primary)] hover:underline">
            Marks & Syllabus →
          </Link>
        </div>

        <div className="bento-card p-4 col-span-2 lg:col-span-1 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold inline-flex items-center gap-1.5">
              <HeartHandshake className="h-4 w-4 text-rose-400" /> Private Vibe Check
            </span>
            <Link href="/student/hub" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]">
              Counsellor
            </Link>
          </div>
          <div className="flex items-center justify-between gap-1">
            {MOODS.map((m) => (
              <motion.button
                key={m.score}
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={() => handleMood(m.score, m.label)}
                aria-label={m.label}
                className={`flex-1 rounded-xl py-2 text-lg border transition-colors ${
                  moodLogged === m.score
                    ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-strong)]"
                }`}
              >
                {m.emoji}
              </motion.button>
            ))}
          </div>
          <p className="text-[10px] text-[var(--text-muted)]">
            Private to you & school counsellor (invisible to classmates/teachers/parents).
          </p>
        </div>

        {/* Notices with Optimistic Emoji Reactions */}
        <div className="bento-card p-4 col-span-2 lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold inline-flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" /> Campus Feed & Highlights
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {notices.map((n) => {
              const counts = noticeReactions[n.id] ?? {};
              return (
                <div
                  key={n.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-sm">{n.title}</p>
                    <Badge variant={n.is_pinned ? "default" : "neutral"}>{n.category}</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ALLOWED_REACTION_EMOJIS.map((emoji) => (
                      <motion.button
                        key={emoji}
                        type="button"
                        whileTap={{ scale: 0.85 }}
                        onClick={() => handleReact(n.id, emoji)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs hover:border-[var(--accent-primary)]"
                      >
                        <span>{emoji}</span>
                        <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">
                          {counts[emoji] ?? 0}
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </div>
              );
            })}

            {remarks.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 space-y-1"
              >
                <Badge variant="success">Teacher Shoutout • {r.category}</Badge>
                <p className="text-xs text-[var(--text-primary)] pt-1">{r.remark}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
