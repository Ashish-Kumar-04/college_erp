"use client";

import React, { useMemo, useRef, useState } from "react";
import { Save, Send, Lock, AlertTriangle, BarChart3 } from "lucide-react";
import { saveMarksBatchAction } from "../actions";
import { computeGradeLetter, type GradeBand } from "@/lib/validators/teacher";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  sections: Array<{ id: string; class_id: string; label: string }>;
  examSubjects: Array<{
    id: string;
    class_id: string;
    label: string;
    max_marks: number;
    pass_marks: number;
    is_locked: boolean;
  }>;
  roster: Array<{
    student_id: string;
    section_id: string;
    roll_no: number;
    name: string;
    admission_no: string;
    attendance_pct: number;
  }>;
  existingMarks: Array<{
    exam_subject_id: string;
    student_id: string;
    section_id: string;
    marks_obtained: number | null;
    is_absent: boolean;
    remarks: string;
    status: string;
  }>;
  gradeScale: GradeBand[];
}

export function MarksClient({
  sections,
  examSubjects,
  roster,
  existingMarks,
  gradeScale,
}: Props) {
  const [sectionId, setSectionId] = useState(sections[0]?.id || "");
  const activeSection = sections.find((s) => s.id === sectionId);
  const matchingExamSubjects = useMemo(
    () => examSubjects.filter((es) => !activeSection || es.class_id === activeSection.class_id),
    [examSubjects, activeSection]
  );

  const [examSubjectId, setExamSubjectId] = useState(matchingExamSubjects[0]?.id || "");
  const activeExamSubj =
    matchingExamSubjects.find((es) => es.id === examSubjectId) || matchingExamSubjects[0];

  const sectionStudents = useMemo(
    () => roster.filter((r) => r.section_id === sectionId),
    [roster, sectionId]
  );

  const [edits, setEdits] = useState<
    Record<string, { marks: string; is_absent: boolean; remarks: string }>
  >({});
  const [saving, setSaving] = useState(false);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  function getRowState(studentId: string) {
    const key = `${activeExamSubj?.id}:${studentId}`;
    if (edits[key]) {
      const orig = existingMarks.find(
        (m) => m.exam_subject_id === activeExamSubj?.id && m.student_id === studentId
      );
      return { ...edits[key], status: orig?.status ?? "draft" };
    }
    const orig = existingMarks.find(
      (m) => m.exam_subject_id === activeExamSubj?.id && m.student_id === studentId
    );
    return {
      marks: orig?.marks_obtained !== null && orig?.marks_obtained !== undefined ? String(orig.marks_obtained) : "",
      is_absent: orig?.is_absent ?? false,
      remarks: orig?.remarks ?? "",
      status: orig?.status ?? "draft",
    };
  }

  function updateRow(
    studentId: string,
    patch: Partial<{ marks: string; is_absent: boolean; remarks: string }>
  ) {
    if (!activeExamSubj) return;
    const key = `${activeExamSubj.id}:${studentId}`;
    const curr = getRowState(studentId);
    setEdits({
      ...edits,
      [key]: {
        marks: patch.marks ?? curr.marks,
        is_absent: patch.is_absent ?? curr.is_absent,
        remarks: patch.remarks ?? curr.remarks,
      },
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, index: number) {
    if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
  }

  // Class performance analytics
  const analytics = useMemo(() => {
    if (!activeExamSubj || sectionStudents.length === 0) {
      return { avgPct: 0, passRate: 0, highest: 0, atRisk: [] as string[] };
    }
    let totalScore = 0;
    let scoredCount = 0;
    let passedCount = 0;
    let highest = 0;
    const atRisk: string[] = [];

    for (const stu of sectionStudents) {
      const row = getRowState(stu.student_id);
      const val = row.marks !== "" && !row.is_absent ? Number(row.marks) : null;
      if (val !== null && !Number.isNaN(val)) {
        scoredCount += 1;
        totalScore += val;
        if (val > highest) highest = val;
        if (val >= activeExamSubj.pass_marks) passedCount += 1;
        if ((val / activeExamSubj.max_marks) * 100 < 40 || stu.attendance_pct < 75) {
          atRisk.push(`${stu.name} (${Math.round((val / activeExamSubj.max_marks) * 100)}% marks, ${stu.attendance_pct}% att.)`);
        }
      } else if (stu.attendance_pct < 75) {
        atRisk.push(`${stu.name} (${stu.attendance_pct}% attendance)`);
      }
    }

    return {
      avgPct: scoredCount > 0 ? Math.round((totalScore / (scoredCount * activeExamSubj.max_marks)) * 100) : 0,
      passRate: scoredCount > 0 ? Math.round((passedCount / scoredCount) * 100) : 0,
      highest,
      atRisk,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExamSubj, sectionStudents, edits, existingMarks]);

  async function handleSave(submitFinal: boolean) {
    if (!activeExamSubj || sectionStudents.length === 0) return;
    setSaving(true);
    const entries = sectionStudents.map((stu) => {
      const row = getRowState(stu.student_id);
      return {
        student_id: stu.student_id,
        marks_obtained: row.is_absent || row.marks === "" ? null : Number(row.marks),
        is_absent: row.is_absent,
        remarks: row.remarks,
      };
    });

    const res = await saveMarksBatchAction({
      exam_subject_id: activeExamSubj.id,
      section_id: sectionId,
      submit_final: submitFinal,
      entries,
    });
    setSaving(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-4">
      {/* Class Performance Analytics + Early Warning */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Class Average</p>
          <p className="text-2xl font-bold font-mono-num mt-1">{analytics.avgPct}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Pass Rate</p>
          <p className="text-2xl font-bold font-mono-num mt-1 text-emerald-400">{analytics.passRate}%</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)]">Highest Score</p>
          <p className="text-2xl font-bold font-mono-num mt-1">
            {analytics.highest} / {activeExamSubj?.max_marks ?? 100}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--text-muted)] flex items-center gap-1">
            <BarChart3 className="h-3.5 w-3.5 text-amber-400" /> Early Warning (Teacher-Only)
          </p>
          <p className="text-2xl font-bold font-mono-num mt-1 text-amber-400">
            {analytics.atRisk.length}
          </p>
        </Card>
      </div>

      {analytics.atRisk.length > 0 && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Support Check Recommended (Attendance &lt;75% or Score &lt;40%)</p>
            <p className="text-amber-300/90 mt-0.5">{analytics.atRisk.join(" • ")}</p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="flex-wrap gap-3">
          <div>
            <CardTitle>Keyboard Marks Grid</CardTitle>
            <CardDescription>
              Use ↑ / ↓ / Enter keys to jump rows • Auto-computes grade letters • Draft → Submit
            </CardDescription>
          </div>
          {activeExamSubj?.is_locked && (
            <Badge variant="danger" className="gap-1">
              <Lock className="h-3 w-3" /> Exam Locked by Admin
            </Badge>
          )}
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value);
                const sec = sections.find((s) => s.id === e.target.value);
                const firstEs = examSubjects.find((es) => es.class_id === sec?.class_id);
                if (firstEs) setExamSubjectId(firstEs.id);
              }}
            >
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>

            <Select value={activeExamSubj?.id || ""} onChange={(e) => setExamSubjectId(e.target.value)}>
              {matchingExamSubjects.map((es) => (
                <option key={es.id} value={es.id}>
                  {es.label}
                </option>
              ))}
            </Select>
          </div>

          {!activeExamSubj || sectionStudents.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-8 text-center">
              Select a section with configured exam subjects.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-[var(--border-subtle)]">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-elevated)] text-xs text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-3 py-2.5 text-left">Roll</th>
                    <th className="px-3 py-2.5 text-left">Student</th>
                    <th className="px-3 py-2.5 text-left">Marks / {activeExamSubj.max_marks}</th>
                    <th className="px-3 py-2.5 text-center">Absent</th>
                    <th className="px-3 py-2.5 text-center">Grade</th>
                    <th className="px-3 py-2.5 text-left">Remarks</th>
                    <th className="px-3 py-2.5 text-right">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {sectionStudents.map((stu, idx) => {
                    const row = getRowState(stu.student_id);
                    const locked = activeExamSubj.is_locked || row.status === "locked";
                    const num = row.marks !== "" ? Number(row.marks) : null;
                    const grade = computeGradeLetter(
                      num,
                      activeExamSubj.max_marks,
                      row.is_absent,
                      gradeScale
                    );

                    return (
                      <tr key={stu.student_id} className="bg-[var(--bg-surface)]">
                        <td className="px-3 py-2 font-mono-num text-xs text-[var(--text-muted)]">
                          {String(stu.roll_no).padStart(2, "0")}
                        </td>
                        <td className="px-3 py-2 font-medium whitespace-nowrap">{stu.name}</td>
                        <td className="px-3 py-2 w-32">
                          <Input
                            ref={(el) => {
                              inputRefs.current[idx] = el;
                            }}
                            type="number"
                            min={0}
                            max={activeExamSubj.max_marks}
                            step="0.5"
                            disabled={locked || row.is_absent}
                            value={row.is_absent ? "" : row.marks}
                            onChange={(e) => updateRow(stu.student_id, { marks: e.target.value })}
                            onKeyDown={(e) => handleKeyDown(e, idx)}
                            className="min-h-9 font-mono-num"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            disabled={locked}
                            checked={row.is_absent}
                            onChange={(e) => updateRow(stu.student_id, { is_absent: e.target.checked })}
                            className="h-4 w-4 accent-[var(--accent-primary)]"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <Badge variant={grade === "E" || grade === "AB" ? "danger" : "default"}>
                            {grade || "—"}
                          </Badge>
                        </td>
                        <td className="px-3 py-2 min-w-[160px]">
                          <Input
                            disabled={locked}
                            value={row.remarks}
                            onChange={(e) => updateRow(stu.student_id, { remarks: e.target.value })}
                            placeholder="Optional note"
                            className="min-h-9 text-xs"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <Badge
                            variant={
                              row.status === "locked"
                                ? "danger"
                                : row.status === "submitted"
                                  ? "success"
                                  : "neutral"
                            }
                          >
                            {row.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {activeExamSubj && !activeExamSubj.is_locked && (
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" disabled={saving} onClick={() => handleSave(false)}>
                <Save className="h-4 w-4" /> Save Draft
              </Button>
              <Button disabled={saving} onClick={() => handleSave(true)}>
                <Send className="h-4 w-4" /> Submit Final Marks
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
