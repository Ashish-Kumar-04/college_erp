"use client";

import React, { useState } from "react";
import { Plus, FileText, CheckCircle2 } from "lucide-react";
import { createAssignmentAction, gradeSubmissionAction } from "../actions";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

interface AssignmentItem {
  id: string;
  title: string;
  description: string;
  due_at: string;
  max_marks: number;
  sectionLabel: string;
  subjectName: string;
}

interface SubmissionItem {
  id: string;
  assignment_id: string;
  studentName: string;
  admissionNo: string;
  submitted_at: string;
  is_late: boolean;
  note: string | null;
  file_ids: string[];
  marks_obtained: number | null;
  feedback: string | null;
  status: string;
}

export function HomeworkClient({
  sections,
  subjects,
  assignments,
  submissions,
}: {
  sections: Array<{ id: string; label: string }>;
  subjects: Array<{ id: string; name: string; code: string }>;
  assignments: AssignmentItem[];
  submissions: SubmissionItem[];
}) {
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    section_id: sections[0]?.id || "",
    subject_id: subjects[0]?.id || "",
    title: "",
    description: "",
    due_at: new Date(Date.now() + 2 * 86400_000).toISOString().slice(0, 16),
    max_marks: 20,
  });

  const [gradeInputs, setGradeInputs] = useState<
    Record<string, { marks: string; feedback: string }>
  >({});

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createAssignmentAction(form);
    setBusy(false);
    if (res.ok) {
      toast.success(res.message);
      setForm({ ...form, title: "", description: "" });
    } else {
      toast.error(res.message);
    }
  }

  async function handleOpenFile(fileId: string) {
    const res = await fetch(`/api/storage/signed-url?fileId=${encodeURIComponent(fileId)}`);
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    } else {
      toast.error(data.error || "Could not open attachment");
    }
  }

  async function handleGrade(sub: SubmissionItem) {
    const draft = gradeInputs[sub.id];
    const marksVal = draft?.marks ?? String(sub.marks_obtained ?? "");
    const feedbackVal = draft?.feedback ?? (sub.feedback || "");
    if (!marksVal) {
      toast.error("Enter marks before saving grade");
      return;
    }

    const res = await gradeSubmissionAction({
      submission_id: sub.id,
      marks_obtained: Number(marksVal),
      feedback: feedbackVal,
    });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Create Homework Assignment</CardTitle>
            <CardDescription>Publishes immediately to enrolled students in the section</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <Label>Section</Label>
                <Select
                  value={form.section_id}
                  onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                >
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Subject</Label>
                <Select
                  value={form.subject_id}
                  onChange={(e) => setForm({ ...form, subject_id: e.target.value })}
                >
                  {subjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Due Date & Time</Label>
                <Input
                  type="datetime-local"
                  required
                  value={form.due_at}
                  onChange={(e) => setForm({ ...form, due_at: e.target.value })}
                />
              </div>
              <div>
                <Label>Max Marks</Label>
                <Input
                  type="number"
                  min={0}
                  max={500}
                  value={form.max_marks}
                  onChange={(e) => setForm({ ...form, max_marks: Number(e.target.value) })}
                />
              </div>
            </div>

            <div>
              <Label>Title</Label>
              <Input
                required
                placeholder="Chapter 5 Numericals (Q1–Q10)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div>
              <Label>Instructions</Label>
              <Textarea
                rows={3}
                placeholder="Show step-by-step derivations and upload photo scan or PDF."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <Button type="submit" disabled={busy}>
              <Plus className="h-4 w-4" /> {busy ? "Publishing..." : "Publish Homework"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {assignments.map((a) => {
          const itemSubs = submissions.filter((s) => s.assignment_id === a.id);
          return (
            <Card key={a.id}>
              <CardHeader className="flex-wrap">
                <div>
                  <CardTitle>{a.title}</CardTitle>
                  <CardDescription>
                    {a.sectionLabel} • {a.subjectName} • Due {formatShortDate(a.due_at)} • Max {a.max_marks} marks
                  </CardDescription>
                </div>
                <Badge variant="default">{itemSubs.length} submission(s)</Badge>
              </CardHeader>
              <CardContent className="space-y-3">
                {a.description && (
                  <p className="text-xs text-[var(--text-secondary)]">{a.description}</p>
                )}

                {itemSubs.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-2">No submissions received yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {itemSubs.map((sub) => {
                      const draft = gradeInputs[sub.id] ?? {
                        marks: sub.marks_obtained !== null ? String(sub.marks_obtained) : "",
                        feedback: sub.feedback ?? "",
                      };
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <p className="text-sm font-semibold">
                                {sub.studentName}{" "}
                                <span className="text-xs text-[var(--text-muted)] font-mono-num">
                                  ({sub.admissionNo})
                                </span>
                              </p>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {sub.note || "No student note"} • {formatShortDate(sub.submitted_at)}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              {sub.is_late && <Badge variant="warning">Late</Badge>}
                              <Badge variant={sub.status === "graded" ? "success" : "neutral"}>
                                {sub.status}
                              </Badge>
                              {sub.file_ids.map((fid, idx) => (
                                <Button
                                  key={fid}
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => handleOpenFile(fid)}
                                >
                                  <FileText className="h-3.5 w-3.5" /> File {idx + 1}
                                </Button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                            <Input
                              type="number"
                              min={0}
                              max={a.max_marks}
                              placeholder={`Marks / ${a.max_marks}`}
                              value={draft.marks}
                              onChange={(e) =>
                                setGradeInputs({
                                  ...gradeInputs,
                                  [sub.id]: { ...draft, marks: e.target.value },
                                })
                              }
                            />
                            <Input
                              className="sm:col-span-3"
                              placeholder="Constructive feedback for student..."
                              value={draft.feedback}
                              onChange={(e) =>
                                setGradeInputs({
                                  ...gradeInputs,
                                  [sub.id]: { ...draft, feedback: e.target.value },
                                })
                              }
                            />
                            <Button size="sm" onClick={() => handleGrade(sub)}>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Save Grade
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
