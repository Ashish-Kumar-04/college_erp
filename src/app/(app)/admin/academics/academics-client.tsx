"use client";

import React, { useState } from "react";
import { Plus, BookOpen, Layers, UserCheck } from "lucide-react";
import {
  assignTeacherAction,
  createAcademicYearAction,
  createClassAction,
  createSectionAction,
  createSubjectAction,
} from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  academicYears: Array<{ id: string; name: string; start_date: string; end_date: string; is_current: boolean }>;
  terms: Array<{ id: string; academic_year_id: string; name: string; start_date: string; end_date: string; weightage_pct: number }>;
  classes: Array<{ id: string; academic_year_id: string; name: string; grade_level: number; sort_order: number }>;
  sections: Array<{ id: string; class_id: string; name: string; room_code: string | null; capacity: number }>;
  subjects: Array<{ id: string; code: string; name: string; is_elective: boolean; color_token: string }>;
  staff: Array<{ id: string; full_name: string; designation: string }>;
  assignments: Array<{ id: string; section_id: string; subject_id: string | null; staff_id: string; is_class_teacher: boolean }>;
}

export function AcademicsClient({
  academicYears,
  terms,
  classes,
  sections,
  subjects,
  staff,
  assignments,
}: Props) {
  const currentAy = academicYears.find((a) => a.is_current) || academicYears[0];
  const [busy, setBusy] = useState(false);

  const [ayForm, setAyForm] = useState({ name: "", start_date: "", end_date: "", is_current: false });
  const [clsForm, setClsForm] = useState({ academic_year_id: currentAy?.id || "", name: "", grade_level: 8 });
  const [secForm, setSecForm] = useState({ class_id: classes[0]?.id || "", name: "", room_code: "", capacity: 40 });
  const [subForm, setSubForm] = useState({ code: "", name: "", color_token: "indigo" });
  const [assignForm, setAssignForm] = useState({
    academic_year_id: currentAy?.id || "",
    section_id: sections[0]?.id || "",
    subject_id: subjects[0]?.id || "",
    staff_id: staff[0]?.id || "",
    is_class_teacher: false,
  });

  async function runAction(fn: () => Promise<{ ok: boolean; message: string }>, reset?: () => void) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      reset?.();
    } else {
      toast.error(res.message);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Academic Years & Terms */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Academic Years & Terms</CardTitle>
              <CardDescription>Configure active sessions and grading terms</CardDescription>
            </div>
            <Layers className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {academicYears.map((ay) => (
                <div
                  key={ay.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3.5 py-2.5 text-sm"
                >
                  <div>
                    <span className="font-semibold">{ay.name}</span>
                    <span className="ml-2 text-xs text-[var(--text-muted)] font-mono-num">
                      {ay.start_date} → {ay.end_date}
                    </span>
                  </div>
                  {ay.is_current && <Badge variant="success">Current</Badge>}
                </div>
              ))}
              <div className="flex flex-wrap gap-2 pt-1">
                {terms.map((t) => (
                  <Badge key={t.id} variant="neutral">
                    {t.name} ({t.weightage_pct}%)
                  </Badge>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => createAcademicYearAction(ayForm), () =>
                  setAyForm({ name: "", start_date: "", end_date: "", is_current: false })
                );
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <Input
                placeholder="2027-2028"
                required
                value={ayForm.name}
                onChange={(e) => setAyForm({ ...ayForm, name: e.target.value })}
              />
              <Input
                type="date"
                required
                value={ayForm.start_date}
                onChange={(e) => setAyForm({ ...ayForm, start_date: e.target.value })}
              />
              <Input
                type="date"
                required
                value={ayForm.end_date}
                onChange={(e) => setAyForm({ ...ayForm, end_date: e.target.value })}
              />
              <Button type="submit" size="sm" disabled={busy} className="sm:col-span-3">
                <Plus className="h-3.5 w-3.5" /> Add Academic Year
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Classes & Sections */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Classes & Sections</CardTitle>
              <CardDescription>Manage grade levels, homerooms, and capacities</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {classes.map((cls) => {
                const clsSections = sections.filter((s) => s.class_id === cls.id);
                return (
                  <div
                    key={cls.id}
                    className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] p-3 text-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{cls.name}</span>
                      <span className="text-xs text-[var(--text-muted)]">Grade {cls.grade_level}</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {clsSections.map((sec) => (
                        <Badge key={sec.id} variant="default">
                          {cls.name}-{sec.name} ({sec.room_code || "No Room"})
                        </Badge>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => createClassAction(clsForm), () =>
                    setClsForm({ ...clsForm, name: "" })
                  );
                }}
                className="space-y-2"
              >
                <Label>New Class</Label>
                <Input
                  placeholder="Class 11"
                  required
                  value={clsForm.name}
                  onChange={(e) => setClsForm({ ...clsForm, name: e.target.value })}
                />
                <Input
                  type="number"
                  min={-2}
                  max={12}
                  value={clsForm.grade_level}
                  onChange={(e) => setClsForm({ ...clsForm, grade_level: Number(e.target.value) })}
                />
                <Button type="submit" size="sm" disabled={busy} className="w-full">
                  Add Class
                </Button>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => createSectionAction(secForm), () =>
                    setSecForm({ ...secForm, name: "", room_code: "" })
                  );
                }}
                className="space-y-2"
              >
                <Label>New Section</Label>
                <Select
                  value={secForm.class_id}
                  onChange={(e) => setSecForm({ ...secForm, class_id: e.target.value })}
                >
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    placeholder="Sec (B)"
                    required
                    value={secForm.name}
                    onChange={(e) => setSecForm({ ...secForm, name: e.target.value })}
                  />
                  <Input
                    placeholder="Room 205"
                    value={secForm.room_code}
                    onChange={(e) => setSecForm({ ...secForm, room_code: e.target.value })}
                  />
                </div>
                <Button type="submit" size="sm" variant="secondary" disabled={busy} className="w-full">
                  Add Section
                </Button>
              </form>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Subjects */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Subjects Catalog</CardTitle>
              <CardDescription>School-wide subjects & color tokens</CardDescription>
            </div>
            <BookOpen className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {subjects.map((sub) => (
                <Badge key={sub.id} variant="neutral" className="px-3 py-1">
                  <span className="font-mono-num font-semibold text-[var(--text-primary)]">{sub.code}</span>
                  <span>{sub.name}</span>
                </Badge>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => createSubjectAction(subForm), () =>
                  setSubForm({ code: "", name: "", color_token: "indigo" })
                );
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <Input
                placeholder="BIO"
                required
                value={subForm.code}
                onChange={(e) => setSubForm({ ...subForm, code: e.target.value.toUpperCase() })}
              />
              <Input
                placeholder="Biology"
                required
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
              />
              <Button type="submit" size="sm" disabled={busy}>
                <Plus className="h-3.5 w-3.5" /> Add Subject
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Class-Subject-Teacher Mapping */}
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Teacher Assignments</CardTitle>
              <CardDescription>Controls teacher RLS access to sections & marks</CardDescription>
            </div>
            <UserCheck className="h-4 w-4 text-cyan-400" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {assignments.map((a) => {
                const sec = sections.find((s) => s.id === a.section_id);
                const cls = classes.find((c) => c.id === sec?.class_id);
                const sub = subjects.find((s) => s.id === a.subject_id);
                const t = staff.find((st) => st.id === a.staff_id);
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] px-3 py-2 text-xs"
                  >
                    <span>
                      <strong className="text-[var(--text-primary)]">{t?.full_name || "Teacher"}</strong>
                      <span className="text-[var(--text-muted)]">
                        {" "}→ {cls?.name} {sec?.name} • {sub?.name || "Homeroom"}
                      </span>
                    </span>
                    {a.is_class_teacher && <Badge variant="default">Class Teacher</Badge>}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => assignTeacherAction(assignForm));
              }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[var(--border-subtle)]"
            >
              <Select
                value={assignForm.section_id}
                onChange={(e) => setAssignForm({ ...assignForm, section_id: e.target.value })}
              >
                {sections.map((s) => {
                  const cls = classes.find((c) => c.id === s.class_id);
                  return (
                    <option key={s.id} value={s.id}>
                      {cls?.name} - {s.name}
                    </option>
                  );
                })}
              </Select>

              <Select
                value={assignForm.subject_id}
                onChange={(e) => setAssignForm({ ...assignForm, subject_id: e.target.value })}
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </Select>

              <Select
                value={assignForm.staff_id}
                onChange={(e) => setAssignForm({ ...assignForm, staff_id: e.target.value })}
              >
                {staff.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.full_name}
                  </option>
                ))}
              </Select>

              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] px-2">
                <input
                  type="checkbox"
                  checked={assignForm.is_class_teacher}
                  onChange={(e) => setAssignForm({ ...assignForm, is_class_teacher: e.target.checked })}
                />
                Class Teacher
              </label>

              <Button type="submit" size="sm" disabled={busy} className="sm:col-span-2">
                Assign Teacher
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
