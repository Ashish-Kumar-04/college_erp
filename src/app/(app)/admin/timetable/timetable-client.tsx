"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { createTimetablePeriodAction, softDeletePeriodAction } from "../actions";
import { detectPeriodClash } from "@/lib/validators/admin";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "sonner";

const DAYS = [
  { num: 1, label: "Mon" },
  { num: 2, label: "Tue" },
  { num: 3, label: "Wed" },
  { num: 4, label: "Thu" },
  { num: 5, label: "Fri" },
];

interface Props {
  timetables: Array<{ id: string; academic_year_id: string; section_id: string; name: string }>;
  periods: Array<{
    id: string;
    timetable_id: string;
    section_id: string;
    day_of_week: number;
    period_no: number;
    start_time: string;
    end_time: string;
    subject_id: string | null;
    staff_id: string | null;
    room_code: string | null;
    is_break: boolean;
  }>;
  sections: Array<{ id: string; label: string; room_code: string | null }>;
  subjects: Array<{ id: string; code: string; name: string }>;
  staff: Array<{ id: string; full_name: string }>;
}

export function TimetableClient({ timetables, periods, sections, subjects, staff }: Props) {
  const [selectedTtId, setSelectedTtId] = useState(timetables[0]?.id || "");
  const activeTt = timetables.find((t) => t.id === selectedTtId) || timetables[0];

  const [form, setForm] = useState({
    day_of_week: 1,
    period_no: 3,
    start_time: "10:00",
    end_time: "10:45",
    subject_id: subjects[0]?.id || "",
    staff_id: staff[0]?.id || "",
    room_code: sections.find((s) => s.id === activeTt?.section_id)?.room_code || "Room 204",
  });
  const [busy, setBusy] = useState(false);

  const subjectMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const staffMap = useMemo(() => new Map(staff.map((s) => [s.id, s.full_name])), [staff]);
  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s.label])), [sections]);

  // Real-time client clash preview across ALL sections in the school
  const liveClash = useMemo(() => {
    if (!activeTt) return { hasClash: false, reasons: [] };
    return detectPeriodClash(
      {
        timetable_id: activeTt.id,
        section_id: activeTt.section_id,
        day_of_week: Number(form.day_of_week),
        period_no: Number(form.period_no),
        staff_id: form.staff_id || null,
        room_code: form.room_code || null,
        is_break: false,
      },
      periods
    );
  }, [activeTt, form, periods]);

  const ttPeriods = periods.filter((p) => p.timetable_id === activeTt?.id);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!activeTt) return;
    setBusy(true);
    const res = await createTimetablePeriodAction({
      academic_year_id: activeTt.academic_year_id,
      timetable_id: activeTt.id,
      section_id: activeTt.section_id,
      ...form,
    });
    setBusy(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>Timetable Builder (Clash-Protected)</CardTitle>
            <CardDescription>
              Detects teacher, room, and section double-bookings live in UI and enforces via Postgres partial unique indexes
            </CardDescription>
          </div>
          <Select
            className="w-56"
            value={activeTt?.id || ""}
            onChange={(e) => setSelectedTtId(e.target.value)}
          >
            {timetables.map((tt) => (
              <option key={tt.id} value={tt.id}>
                {sectionMap.get(tt.section_id) || tt.name}
              </option>
            ))}
          </Select>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Add Slot Form */}
          <form
            onSubmit={handleAdd}
            className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              <div>
                <Label>Day</Label>
                <Select
                  value={form.day_of_week}
                  onChange={(e) => setForm({ ...form, day_of_week: Number(e.target.value) })}
                >
                  {DAYS.map((d) => (
                    <option key={d.num} value={d.num}>
                      {d.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Period #</Label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={form.period_no}
                  onChange={(e) => setForm({ ...form, period_no: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label>Start</Label>
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                />
              </div>
              <div>
                <Label>End</Label>
                <Input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                />
              </div>
              <div>
                <Label>Subject</Label>
                <Select
                  value={form.subject_id}
                  onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Teacher</Label>
                <Select
                  value={form.staff_id}
                  onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.full_name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Room</Label>
                <Input
                  value={form.room_code}
                  onChange={(e) => setForm({ ...form, room_code: e.target.value })}
                />
              </div>
            </div>

            {liveClash.hasClash && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300"
              >
                <AlertTriangle className="h-4 w-4 shrink-0 text-red-400 mt-0.5" />
                <div>
                  <p className="font-semibold">Schedule Clash Detected</p>
                  <ul className="list-disc pl-4 mt-0.5">
                    {liveClash.reasons.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            <Button type="submit" size="sm" disabled={busy || liveClash.hasClash}>
              <Plus className="h-3.5 w-3.5" /> {busy ? "Saving..." : "Add Period Slot"}
            </Button>
          </form>

          {/* Grid Display */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {DAYS.map((day) => {
              const daySlots = ttPeriods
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
                  {daySlots.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-4 text-center">No periods</p>
                  ) : (
                    daySlots.map((p) => {
                      const sub = p.subject_id ? subjectMap.get(p.subject_id) : null;
                      return (
                        <div
                          key={p.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <Badge variant="neutral">P{p.period_no}</Badge>
                            <button
                              type="button"
                              aria-label="Remove period"
                              onClick={async () => {
                                const res = await softDeletePeriodAction(p.id);
                                if (res.ok) toast.success(res.message);
                                else toast.error(res.message);
                              }}
                              className="text-[var(--text-muted)] hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <p className="font-semibold">{sub?.name || "Break"}</p>
                          <p className="text-[var(--text-secondary)]">
                            {p.staff_id ? staffMap.get(p.staff_id) : "—"}
                          </p>
                          <p className="font-mono-num text-[10px] text-[var(--text-muted)]">
                            {p.start_time.slice(0, 5)}–{p.end_time.slice(0, 5)} • {p.room_code || "—"}
                          </p>
                        </div>
                      );
                    })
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
