"use client";

import React, { useState } from "react";
import { Plus, Upload, Heart, CalendarClock, BookOpen } from "lucide-react";
import {
  createLessonPlanAction,
  createPtmSlotAction,
  createStudentRemarkAction,
  createStudyMaterialAction,
  requestTeacherLeaveAction,
  updateLessonStatusAction,
} from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

type Tab = "syllabus" | "materials" | "remarks" | "ptm";

interface Props {
  sections: Array<{ id: string; class_id: string; label: string }>;
  classSubjects: Array<{ id: string; class_id: string; subject_id: string; label: string }>;
  lessonPlans: Array<{ id: string; unit_title: string; planned_date: string; status: string; notes: string | null }>;
  studyMaterials: Array<{
    id: string;
    title: string;
    material_type: string;
    unit_name: string | null;
    external_url: string | null;
    file_id: string | null;
    subjectName: string;
  }>;
  students: Array<{ id: string; first_name: string | null; last_name: string | null; admission_no: string | null }>;
  remarks: Array<{ id: string; studentName: string; category: string; is_positive: boolean; remark: string }>;
  myLeaves: Array<{ id: string; start_date: string; end_date: string; reason: string; status: string }>;
  ptmSlots: Array<{
    id: string;
    slot_date: string;
    start_time: string;
    end_time: string;
    location_or_link: string;
    status: string;
    bookedStudent: string | null;
  }>;
}

export function ClassroomClient({
  sections,
  classSubjects,
  lessonPlans,
  studyMaterials,
  students,
  remarks,
  myLeaves,
  ptmSlots,
}: Props) {
  const [tab, setTab] = useState<Tab>("syllabus");
  const [busy, setBusy] = useState(false);

  const [lessonForm, setLessonForm] = useState({
    class_subject_id: classSubjects[0]?.id || "",
    section_id: sections[0]?.id || "",
    unit_title: "",
    planned_date: new Date().toISOString().slice(0, 10),
    notes: "",
  });

  const [matForm, setMatForm] = useState({
    class_subject_id: classSubjects[0]?.id || "",
    title: "",
    material_type: "notes",
    unit_name: "",
    external_url: "",
  });
  const [matFile, setMatFile] = useState<File | null>(null);

  const [remarkForm, setRemarkForm] = useState({
    student_id: students[0]?.id || "",
    category: "praise",
    is_positive: true,
    remark: "",
  });

  const [leaveForm, setLeaveForm] = useState({
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  const [ptmForm, setPtmForm] = useState({
    slot_date: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 10),
    start_time: "14:00",
    end_time: "14:20",
    location_or_link: "Room 204",
  });

  async function handleMaterialSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cs = classSubjects.find((c) => c.id === matForm.class_subject_id);
    if (!cs) return;
    setBusy(true);
    try {
      let fileId: string | null = null;
      if (matFile) {
        const signRes = await fetch("/api/storage/signed-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bucket: "study-materials",
            filename: matFile.name,
            mime_type: matFile.type || "application/pdf",
            size_bytes: matFile.size,
            entity_type: "study_material",
          }),
        });
        const signData = (await signRes.json()) as {
          fileId?: string;
          signedUrl?: string;
          error?: string;
        };
        if (!signRes.ok || !signData.signedUrl) throw new Error(signData.error || "Upload failed");

        await fetch(signData.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": matFile.type || "application/pdf" },
          body: matFile,
        });
        fileId = signData.fileId ?? null;
      }

      const res = await createStudyMaterialAction({
        class_id: cs.class_id,
        subject_id: cs.subject_id,
        title: matForm.title,
        material_type: matForm.material_type,
        unit_name: matForm.unit_name,
        external_url: matForm.external_url,
        file_id: fileId,
      });
      if (res.ok) {
        toast.success(res.message);
        setMatForm({ ...matForm, title: "", unit_name: "", external_url: "" });
        setMatFile(null);
      } else {
        toast.error(res.message);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["syllabus", "Syllabus & Lessons"],
            ["materials", "Study Materials"],
            ["remarks", "Positive Remarks"],
            ["ptm", "Leave & PTM Slots"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={tab === key ? "default" : "secondary"}
            onClick={() => setTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {tab === "syllabus" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Lesson Plans & Syllabus Tracker</CardTitle>
              <CardDescription>Track unit completion across your assigned subjects</CardDescription>
            </div>
            <BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const res = await createLessonPlanAction(lessonForm);
                setBusy(false);
                if (res.ok) {
                  toast.success(res.message);
                  setLessonForm({ ...lessonForm, unit_title: "", notes: "" });
                } else toast.error(res.message);
              }}
              className="grid grid-cols-1 sm:grid-cols-4 gap-2.5"
            >
              <Select
                value={lessonForm.class_subject_id}
                onChange={(e) => setLessonForm({ ...lessonForm, class_subject_id: e.target.value })}
              >
                {classSubjects.map((cs) => (
                  <option key={cs.id} value={cs.id}>
                    {cs.label}
                  </option>
                ))}
              </Select>
              <Input
                required
                placeholder="Unit Title (e.g. Ch 4: Light)"
                value={lessonForm.unit_title}
                onChange={(e) => setLessonForm({ ...lessonForm, unit_title: e.target.value })}
              />
              <Input
                type="date"
                value={lessonForm.planned_date}
                onChange={(e) => setLessonForm({ ...lessonForm, planned_date: e.target.value })}
              />
              <Button type="submit" disabled={busy}>
                <Plus className="h-4 w-4" /> Add Lesson
              </Button>
            </form>

            <div className="space-y-2">
              {lessonPlans.map((lp) => (
                <div
                  key={lp.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-sm"
                >
                  <div>
                    <p className="font-semibold">{lp.unit_title}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono-num">Planned: {lp.planned_date}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(["planned", "in_progress", "completed"] as const).map((st) => (
                      <Button
                        key={st}
                        size="sm"
                        variant={lp.status === st ? "default" : "ghost"}
                        onClick={async () => {
                          const res = await updateLessonStatusAction(lp.id, st);
                          if (res.ok) toast.success(res.message);
                        }}
                      >
                        {st.replace("_", " ")}
                      </Button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "materials" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Study Material Library Upload</CardTitle>
              <CardDescription>Upload PDFs/images to private storage or link curated videos</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleMaterialSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  value={matForm.class_subject_id}
                  onChange={(e) => setMatForm({ ...matForm, class_subject_id: e.target.value })}
                >
                  {classSubjects.map((cs) => (
                    <option key={cs.id} value={cs.id}>
                      {cs.label}
                    </option>
                  ))}
                </Select>
                <Select
                  value={matForm.material_type}
                  onChange={(e) => setMatForm({ ...matForm, material_type: e.target.value })}
                >
                  <option value="notes">Class Notes</option>
                  <option value="video_link">Video Link</option>
                  <option value="prev_paper">Previous Paper</option>
                  <option value="syllabus">Syllabus PDF</option>
                </Select>
                <Input
                  placeholder="Unit Name (e.g. Unit 3)"
                  value={matForm.unit_name}
                  onChange={(e) => setMatForm({ ...matForm, unit_name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  required
                  placeholder="Material Title"
                  value={matForm.title}
                  onChange={(e) => setMatForm({ ...matForm, title: e.target.value })}
                />
                <Input
                  type="url"
                  placeholder="Optional External Video/Doc URL"
                  value={matForm.external_url}
                  onChange={(e) => setMatForm({ ...matForm, external_url: e.target.value })}
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Input
                  type="file"
                  accept="application/pdf,image/webp,image/png,image/jpeg"
                  onChange={(e) => setMatFile(e.target.files?.[0] || null)}
                  className="max-w-xs"
                />
                <Button type="submit" disabled={busy}>
                  <Upload className="h-4 w-4" /> {busy ? "Uploading..." : "Publish Material"}
                </Button>
              </div>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {studyMaterials.map((m) => (
                <div
                  key={m.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <Badge variant="default">{m.material_type}</Badge>
                    <span className="text-[var(--text-muted)]">{m.subjectName}</span>
                  </div>
                  <p className="text-sm font-semibold">{m.title}</p>
                  {m.unit_name && <p className="text-[var(--text-muted)]">{m.unit_name}</p>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "remarks" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Positive-First Student Remarks</CardTitle>
              <CardDescription>Celebrate effort & strengths, share constructive guidance</CardDescription>
            </div>
            <Heart className="h-4 w-4 text-rose-400" />
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setBusy(true);
                const res = await createStudentRemarkAction(remarkForm);
                setBusy(false);
                if (res.ok) {
                  toast.success(res.message);
                  setRemarkForm({ ...remarkForm, remark: "" });
                } else toast.error(res.message);
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select
                  value={remarkForm.student_id}
                  onChange={(e) => setRemarkForm({ ...remarkForm, student_id: e.target.value })}
                >
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.first_name} {s.last_name} ({s.admission_no})
                    </option>
                  ))}
                </Select>
                <Select
                  value={remarkForm.category}
                  onChange={(e) => setRemarkForm({ ...remarkForm, category: e.target.value })}
                >
                  <option value="praise">Praise</option>
                  <option value="effort">Effort</option>
                  <option value="conduct">Conduct</option>
                  <option value="improvement">Improvement</option>
                </Select>
                <label className="flex items-center gap-2 text-xs px-2">
                  <input
                    type="checkbox"
                    checked={remarkForm.is_positive}
                    onChange={(e) => setRemarkForm({ ...remarkForm, is_positive: e.target.checked })}
                  />
                  Positive Highlight
                </label>
              </div>
              <Textarea
                required
                rows={2}
                placeholder="Great teamwork during the Physics lab experiment!"
                value={remarkForm.remark}
                onChange={(e) => setRemarkForm({ ...remarkForm, remark: e.target.value })}
              />
              <Button type="submit" disabled={busy}>
                Save Remark
              </Button>
            </form>

            <div className="space-y-2">
              {remarks.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{r.studentName}</span>
                    <Badge variant={r.is_positive ? "success" : "warning"}>{r.category}</Badge>
                  </div>
                  <p className="text-[var(--text-secondary)]">{r.remark}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "ptm" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>My Leave Requests</CardTitle>
                <CardDescription>Request leave for Admin approval</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const res = await requestTeacherLeaveAction(leaveForm);
                  setBusy(false);
                  if (res.ok) {
                    toast.success(res.message);
                    setLeaveForm({ ...leaveForm, reason: "" });
                  } else toast.error(res.message);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>From</Label>
                    <Input
                      type="date"
                      value={leaveForm.start_date}
                      onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label>To</Label>
                    <Input
                      type="date"
                      value={leaveForm.end_date}
                      onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <Input
                  required
                  placeholder="Reason for leave..."
                  value={leaveForm.reason}
                  onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                />
                <Button type="submit" disabled={busy} className="w-full">
                  Submit Leave Request
                </Button>
              </form>

              <div className="space-y-2">
                {myLeaves.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                  >
                    <span>
                      {l.start_date} → {l.end_date}: {l.reason}
                    </span>
                    <Badge variant={l.status === "approved" ? "success" : l.status === "rejected" ? "danger" : "warning"}>
                      {l.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Parent-Teacher Meeting (PTM) Slots</CardTitle>
                <CardDescription>Open bookable slots for parents</CardDescription>
              </div>
              <CalendarClock className="h-4 w-4 text-cyan-400" />
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusy(true);
                  const res = await createPtmSlotAction(ptmForm);
                  setBusy(false);
                  if (res.ok) toast.success(res.message);
                  else toast.error(res.message);
                }}
                className="grid grid-cols-2 gap-2"
              >
                <Input
                  type="date"
                  value={ptmForm.slot_date}
                  onChange={(e) => setPtmForm({ ...ptmForm, slot_date: e.target.value })}
                />
                <Input
                  placeholder="Room 204 / Meet link"
                  value={ptmForm.location_or_link}
                  onChange={(e) => setPtmForm({ ...ptmForm, location_or_link: e.target.value })}
                />
                <Input
                  type="time"
                  value={ptmForm.start_time}
                  onChange={(e) => setPtmForm({ ...ptmForm, start_time: e.target.value })}
                />
                <Input
                  type="time"
                  value={ptmForm.end_time}
                  onChange={(e) => setPtmForm({ ...ptmForm, end_time: e.target.value })}
                />
                <Button type="submit" disabled={busy} className="col-span-2">
                  Open PTM Slot
                </Button>
              </form>

              <div className="space-y-2">
                {ptmSlots.map((slot) => (
                  <div
                    key={slot.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-mono-num font-semibold">
                        {slot.slot_date} • {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)}
                      </p>
                      <p className="text-[var(--text-muted)]">
                        {slot.location_or_link} {slot.bookedStudent ? `• Booked (${slot.bookedStudent})` : ""}
                      </p>
                    </div>
                    <Badge variant={slot.status === "booked" ? "success" : "neutral"}>{slot.status}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
