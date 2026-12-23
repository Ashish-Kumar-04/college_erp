"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CheckCheck, CloudOff, RefreshCw, Wifi, Send } from "lucide-react";
import {
  enqueueAttendanceBatch,
  getPendingAttendanceBatches,
  removePendingAttendanceBatch,
  type OfflineAttendancePayload,
} from "@/lib/offline/attendance-queue";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { toast } from "sonner";

type Status = "present" | "absent" | "late" | "excused";

interface Props {
  today: string;
  sections: Array<{ id: string; label: string }>;
  periods: Array<{ id: string; section_id: string; label: string }>;
  roster: Array<{
    student_id: string;
    section_id: string;
    roll_no: number;
    name: string;
    admission_no: string;
  }>;
  initialAttendance: Array<{
    student_id: string;
    section_id: string;
    period_id: string | null;
    status: Status;
  }>;
}

const STATUS_STYLE: Record<Status, string> = {
  present: "bg-emerald-500/15 text-emerald-400 border-emerald-500/40",
  absent: "bg-red-500/20 text-red-300 border-red-500/50",
  late: "bg-amber-500/20 text-amber-300 border-amber-500/50",
  excused: "bg-sky-500/20 text-sky-300 border-sky-500/50",
};

export function AttendanceClient({
  today,
  sections,
  periods,
  roster,
  initialAttendance,
}: Props) {
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const [date, setDate] = useState(today);
  const [periodId, setPeriodId] = useState<string>("");
  const [online, setOnline] = useState(true);
  const [pendingQueue, setPendingQueue] = useState<OfflineAttendancePayload[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const sectionStudents = useMemo(
    () => roster.filter((r) => r.section_id === sectionId),
    [roster, sectionId]
  );

  const [statusMap, setStatusMap] = useState<Record<string, Status>>(() => {
    const map: Record<string, Status> = {};
    for (const r of roster) map[r.student_id] = "present";
    for (const a of initialAttendance) {
      if (!a.period_id) map[a.student_id] = a.status;
    }
    return map;
  });

  const refreshQueue = useCallback(async () => {
    try {
      const items = await getPendingAttendanceBatches();
      setPendingQueue(items);
    } catch {
      // IndexedDB unavailable in restricted mode
    }
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    const items = await getPendingAttendanceBatches();
    if (items.length === 0) return;

    let synced = 0;
    for (const item of items) {
      try {
        const res = await fetch("/api/teacher/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...item, synced_from_offline: true }),
        });
        if (res.ok) {
          await removePendingAttendanceBatch(item.client_temp_id);
          synced += 1;
        }
      } catch {
        break;
      }
    }
    await refreshQueue();
    if (synced > 0) {
      toast.success(`Synced ${synced} offline attendance batch(es)!`);
    }
  }, [refreshQueue]);

  useEffect(() => {
    setOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    refreshQueue();

    const handleOnline = () => {
      setOnline(true);
      syncOfflineQueue();
    };
    const handleOffline = () => setOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [refreshQueue, syncOfflineQueue]);

  function markAllPresent() {
    const next = { ...statusMap };
    for (const stu of sectionStudents) next[stu.student_id] = "present";
    setStatusMap(next);
    toast.success(`All ${sectionStudents.length} students marked Present`);
  }

  function cycleStatus(studentId: string) {
    const order: Status[] = ["present", "absent", "late", "excused"];
    const curr = statusMap[studentId] || "present";
    const next = order[(order.indexOf(curr) + 1) % order.length];
    setStatusMap({ ...statusMap, [studentId]: next });
  }

  async function handleSubmit() {
    if (!sectionId || sectionStudents.length === 0) return;
    setSubmitting(true);

    const payload: OfflineAttendancePayload = {
      client_temp_id: crypto.randomUUID(),
      section_id: sectionId,
      attendance_date: date,
      period_id: periodId || null,
      entries: sectionStudents.map((s) => ({
        student_id: s.student_id,
        status: statusMap[s.student_id] || "present",
      })),
      queued_at: new Date().toISOString(),
    };

    try {
      if (!navigator.onLine) throw new Error("offline");
      const res = await fetch("/api/teacher/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, synced_from_offline: false }),
      });
      const data = (await res.json()) as { saved?: number; absentAlerts?: number; error?: string };
      if (!res.ok) throw new Error(data.error || "Save failed");

      toast.success(
        `Saved ${data.saved} records${data.absentAlerts ? ` • ${data.absentAlerts} parent alert(s) sent` : ""}`
      );
    } catch {
      await enqueueAttendanceBatch(payload);
      await refreshQueue();
      toast.warning("Saved to offline queue! Will auto-sync when connection returns.");
    } finally {
      setSubmitting(false);
    }
  }

  const counts = useMemo(() => {
    const c = { present: 0, absent: 0, late: 0, excused: 0 };
    for (const stu of sectionStudents) {
      c[statusMap[stu.student_id] || "present"] += 1;
    }
    return c;
  }, [sectionStudents, statusMap]);

  const sectionPeriods = periods.filter((p) => p.section_id === sectionId);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-wrap gap-3">
          <div>
            <CardTitle>10-Second Attendance</CardTitle>
            <CardDescription>
              All Present by default • Tap only exceptions • Offline IndexedDB queue supported
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant={online ? "success" : "warning"} className="gap-1">
              {online ? <Wifi className="h-3 w-3" /> : <CloudOff className="h-3 w-3" />}
              {online ? "Online" : "Offline Mode"}
            </Badge>
            {pendingQueue.length > 0 && (
              <Button size="sm" variant="secondary" onClick={syncOfflineQueue}>
                <RefreshCw className="h-3.5 w-3.5" /> Sync ({pendingQueue.length})
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <Select value={periodId} onChange={(e) => setPeriodId(e.target.value)}>
              <option value="">Daily Homeroom Attendance</option>
              {sectionPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
            <div className="flex flex-wrap gap-2 text-xs font-mono-num">
              <Badge variant="success">Present: {counts.present}</Badge>
              <Badge variant="danger">Absent: {counts.absent}</Badge>
              <Badge variant="warning">Late: {counts.late}</Badge>
              <Badge variant="neutral">Excused: {counts.excused}</Badge>
            </div>
            <Button size="sm" variant="secondary" onClick={markAllPresent}>
              <CheckCheck className="h-4 w-4 text-emerald-400" /> All Present
            </Button>
          </div>

          {sectionStudents.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-8 text-center">
              No students enrolled in this section yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
              {sectionStudents.map((stu) => {
                const st = statusMap[stu.student_id] || "present";
                return (
                  <div
                    key={stu.student_id}
                    className="flex items-center justify-between gap-3 bg-[var(--bg-elevated)]/40 px-4 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => cycleStatus(stu.student_id)}
                      className="flex-1 text-left min-h-11 flex items-center gap-3"
                    >
                      <span className="font-mono-num text-xs w-7 text-[var(--text-muted)]">
                        #{String(stu.roll_no).padStart(2, "0")}
                      </span>
                      <div>
                        <p className="text-sm font-semibold">{stu.name}</p>
                        <p className="text-[11px] text-[var(--text-muted)] font-mono-num">
                          {stu.admission_no}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1">
                      {(["present", "absent", "late", "excused"] as Status[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => setStatusMap({ ...statusMap, [stu.student_id]: opt })}
                          className={cn(
                            "rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold uppercase transition-all min-h-9",
                            st === opt
                              ? STATUS_STYLE[opt]
                              : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          )}
                        >
                          {opt.slice(0, 1)}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <Button
            onClick={handleSubmit}
            disabled={submitting || sectionStudents.length === 0}
            className="w-full"
          >
            <Send className="h-4 w-4" />
            {submitting ? "Saving Attendance..." : "Submit Attendance"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
