"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CalendarDays, WifiOff } from "lucide-react";
import { cacheStudentValue, readCachedStudentValue } from "@/lib/offline/student-cache";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const DAYS = [
  { num: 1, label: "Mon" },
  { num: 2, label: "Tue" },
  { num: 3, label: "Wed" },
  { num: 4, label: "Thu" },
  { num: 5, label: "Fri" },
];

interface PeriodRow {
  id: string;
  day_of_week: number;
  period_no: number;
  start_time: string;
  end_time: string;
  room_code: string | null;
  is_break: boolean;
  subject: string;
  teacher: string;
}

export function ScheduleClient({
  sectionLabel,
  periods,
  attendance,
}: {
  sectionLabel: string;
  periods: PeriodRow[];
  attendance: Array<{ attendance_date: string; status: string }>;
}) {
  const [cachedPeriods, setCachedPeriods] = useState<PeriodRow[]>(periods);
  const [offlineFallback, setOfflineFallback] = useState(false);

  useEffect(() => {
    if (periods.length > 0) {
      cacheStudentValue("student:timetable", periods);
      setCachedPeriods(periods);
    } else if (typeof navigator !== "undefined" && !navigator.onLine) {
      readCachedStudentValue<PeriodRow[]>("student:timetable").then((saved) => {
        if (saved && saved.length > 0) {
          setCachedPeriods(saved);
          setOfflineFallback(true);
        }
      });
    }
  }, [periods]);

  // Build 16-week (112-day) GitHub-style calendar heatmap cells
  const heatmap = useMemo(() => {
    const statusByDate = new Map(attendance.map((a) => [a.attendance_date, a.status]));
    const cells: Array<{ date: string; status: string }> = [];
    const today = new Date();
    for (let i = 111; i >= 0; i--) {
      const d = new Date(today.getTime() - i * 86400_000);
      const iso = d.toISOString().slice(0, 10);
      cells.push({ date: iso, status: statusByDate.get(iso) ?? "none" });
    }
    return cells;
  }, [attendance]);

  const stats = useMemo(() => {
    const total = attendance.length;
    const present = attendance.filter((a) => a.status === "present" || a.status === "late").length;
    return {
      total,
      present,
      pct: total > 0 ? Math.round((present / total) * 100) : 100,
    };
  }, [attendance]);

  return (
    <div className="space-y-6">
      {/* 16-Week Attendance Heatmap */}
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>Attendance Heatmap (16 Weeks)</CardTitle>
            <CardDescription>
              {stats.pct}% attendance ({stats.present}/{stats.total} marked school days)
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Present</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500" /> Late</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500" /> Absent</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 overflow-x-auto pb-2">
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.status}`}
                className={`h-3.5 w-3.5 rounded-[4px] border border-white/5 ${
                  cell.status === "present"
                    ? "bg-emerald-500"
                    : cell.status === "late"
                      ? "bg-amber-400"
                      : cell.status === "absent"
                        ? "bg-rose-500"
                        : cell.status === "excused"
                          ? "bg-sky-400"
                          : "bg-[var(--bg-elevated)]"
                }`}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Weekly Timetable (Offline Cached) */}
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" />
              Weekly Timetable • {sectionLabel}
            </CardTitle>
            <CardDescription>Cached locally in IndexedDB for instant offline access</CardDescription>
          </div>
          {offlineFallback && (
            <Badge variant="warning" className="gap-1">
              <WifiOff className="h-3 w-3" /> Offline Cache
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {DAYS.map((day) => {
              const slots = cachedPeriods
                .filter((p) => p.day_of_week === day.num)
                .sort((a, b) => a.period_no - b.period_no);
              return (
                <div
                  key={day.num}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/50 p-3 space-y-2"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                    {day.label}
                  </p>
                  {slots.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">No classes</p>
                  ) : (
                    slots.map((s) => (
                      <div
                        key={s.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs space-y-0.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{s.subject}</span>
                          <Badge variant="neutral">P{s.period_no}</Badge>
                        </div>
                        <p className="text-[var(--text-secondary)]">{s.teacher}</p>
                        <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                          {s.start_time.slice(0, 5)}–{s.end_time.slice(0, 5)} • {s.room_code || "—"}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
