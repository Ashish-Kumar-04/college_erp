"use client";

import React, { useState } from "react";
import {
  Award,
  BookOpen,
  Bus,
  Megaphone,
  ShieldCheck,
  Settings as SettingsIcon,
  FileDown,
  Lock,
  Plus,
} from "lucide-react";
import {
  addExamSubjectAction,
  addLibraryBookAction,
  assignTransportAction,
  createEventAction,
  createExamAction,
  createTransportRouteAction,
  createTransportStopAction,
  issueLibraryBookAction,
  publishAndLockExamAction,
  publishNoticeAction,
  returnLibraryBookAction,
  updateSchoolSettingsAction,
} from "./actions";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

type OpsTab = "exams" | "library" | "transport" | "comms" | "audit" | "settings";

interface Props {
  terms: Array<{ id: string; name: string }>;
  classes: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string; code: string }>;
  exams: Array<{ id: string; name: string; exam_type: string; start_date: string; end_date: string; is_published: boolean; is_locked: boolean }>;
  reportCards: Array<{ id: string; examName: string; studentName: string; admissionNo: string; percentage: number; overallGrade: string }>;
  books: Array<{ id: string; isbn: string | null; title: string; author: string; category: string; shelf_code: string | null; total_copies: number; available_copies: number }>;
  issues: Array<{ id: string; status: string; due_at: string; fine_paise: number; bookTitle: string; borrowerName: string }>;
  borrowers: Array<{ id: string; full_name: string; role: string }>;
  routes: Array<{ id: string; route_code: string; name: string; vehicle_no: string; driver_name: string; capacity: number; status_note: string }>;
  stops: Array<{ id: string; route_id: string; stop_order: number; stop_name: string; morning_eta: string; afternoon_eta: string }>;
  students: Array<{ id: string; first_name: string | null; last_name: string | null; admission_no: string | null }>;
  notices: Array<{ id: string; title: string; category: string; is_pinned: boolean; published_at: string }>;
  events: Array<{ id: string; title: string; event_type: string; starts_at: string; location: string | null; is_club: boolean }>;
  audits: Array<{ id: string; action: string; table_name: string; actor_role: string | null; prev_hash: string; entry_hash: string; created_at: string }>;
  initialSettings: {
    tagline: string;
    start: string;
    end: string;
    messagingWindowOnly: boolean;
    aiEnabled: boolean;
  };
}

export function OperationsClient({
  terms,
  classes,
  subjects,
  exams,
  reportCards,
  books,
  issues,
  borrowers,
  routes,
  stops,
  students,
  notices,
  events,
  audits,
  initialSettings,
}: Props) {
  const [tab, setTab] = useState<OpsTab>("exams");
  const [busy, setBusy] = useState(false);

  const [examForm, setExamForm] = useState({
    term_id: terms[0]?.id || "",
    name: "",
    exam_type: "unit_test",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10),
  });
  const [examSubjForm, setExamSubjForm] = useState({
    exam_id: exams[0]?.id || "",
    class_id: classes[0]?.id || "",
    subject_id: subjects[0]?.id || "",
    exam_date: new Date().toISOString().slice(0, 10),
    max_marks: 100,
    pass_marks: 33,
  });

  const [bookForm, setBookForm] = useState({
    isbn: "",
    title: "",
    author: "",
    category: "Science",
    shelf_code: "",
    total_copies: 3,
  });
  const [issueForm, setIssueForm] = useState({
    book_id: books[0]?.id || "",
    borrower_profile_id: borrowers[0]?.id || "",
    due_days: 14,
  });

  const [routeForm, setRouteForm] = useState({
    route_code: "",
    name: "",
    vehicle_no: "",
    driver_name: "",
    driver_phone: "",
    capacity: 40,
  });
  const [stopForm, setStopForm] = useState({
    route_id: routes[0]?.id || "",
    stop_order: 2,
    stop_name: "",
    morning_eta: "07:45",
    afternoon_eta: "15:25",
  });
  const [assignTrForm, setAssignTrForm] = useState({
    student_id: students[0]?.id || "",
    route_id: routes[0]?.id || "",
    stop_id: stops[0]?.id || "",
  });

  const [noticeForm, setNoticeForm] = useState({
    title: "",
    body: "",
    category: "general",
    is_pinned: false,
    target_role: "",
  });
  const [eventForm, setEventForm] = useState({
    title: "",
    description: "",
    event_type: "event",
    starts_at: new Date(Date.now() + 3 * 86400_000).toISOString().slice(0, 16),
    ends_at: new Date(Date.now() + 3 * 86400_000 + 7200_000).toISOString().slice(0, 16),
    location: "",
    is_club: false,
  });

  const [settingsForm, setSettingsForm] = useState({
    tagline: initialSettings.tagline,
    school_hours_start: initialSettings.start,
    school_hours_end: initialSettings.end,
    messaging_window_only: initialSettings.messagingWindowOnly,
    ai_enabled: initialSettings.aiEnabled,
  });

  async function runAction(fn: () => Promise<{ ok: boolean; message: string }>) {
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Campus Operations"
        description="Manage exams & report cards, library books, transport routes, circulars, audit logs, and school policy."
        icon={<Award className="h-5 w-5" aria-hidden="true" />}
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "exams", label: "Exams & Cards", count: exams.length, icon: <Award className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "library", label: "Library", count: books.length, icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "transport", label: "Transport", count: routes.length, icon: <Bus className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "comms", label: "Notices & Events", count: notices.length, icon: <Megaphone className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "audit", label: "Audit & Exports", count: audits.length, icon: <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "settings", label: "Settings", icon: <SettingsIcon className="h-3.5 w-3.5" aria-hidden="true" /> },
        ]}
      />

      {/* TAB 1: Exams & Report Cards */}
      {tab === "exams" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Create Exam</CardTitle>
                  <CardDescription>Define exam cycle and active grading dates</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(() => createExamAction(examForm));
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div>
                    <Label htmlFor="ops-exam-term">Academic Term</Label>
                    <Select id="ops-exam-term" value={examForm.term_id} onChange={(e) => setExamForm({ ...examForm, term_id: e.target.value })}>
                      {terms.map((t) => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="ops-exam-type">Exam Category</Label>
                    <Select id="ops-exam-type" value={examForm.exam_type} onChange={(e) => setExamForm({ ...examForm, exam_type: e.target.value })}>
                      <option value="unit_test">Unit Test</option>
                      <option value="midterm">Midterm</option>
                      <option value="final">Final</option>
                      <option value="practical">Practical</option>
                    </Select>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="ops-exam-name">Exam Name</Label>
                    <Input
                      id="ops-exam-name"
                      required
                      placeholder="e.g. Annual Finals 2027"
                      value={examForm.name}
                      onChange={(e) => setExamForm({ ...examForm, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="ops-exam-start">Start Date</Label>
                    <Input id="ops-exam-start" type="date" value={examForm.start_date} onChange={(e) => setExamForm({ ...examForm, start_date: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="ops-exam-end">End Date</Label>
                    <Input id="ops-exam-end" type="date" value={examForm.end_date} onChange={(e) => setExamForm({ ...examForm, end_date: e.target.value })} />
                  </div>
                  <Button type="submit" disabled={busy} className="sm:col-span-2">
                    {busy ? "Saving..." : "Create Exam"}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div>
                  <CardTitle>Schedule Exam Subject</CardTitle>
                  <CardDescription>Bind paper max/pass marks to a class</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    runAction(() => addExamSubjectAction(examSubjForm));
                  }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div>
                    <Label htmlFor="ops-subj-exam">Exam</Label>
                    <Select id="ops-subj-exam" value={examSubjForm.exam_id} onChange={(e) => setExamSubjForm({ ...examSubjForm, exam_id: e.target.value })}>
                      {exams.map((ex) => (
                        <option key={ex.id} value={ex.id}>{ex.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="ops-subj-class">Class</Label>
                    <Select id="ops-subj-class" value={examSubjForm.class_id} onChange={(e) => setExamSubjForm({ ...examSubjForm, class_id: e.target.value })}>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="ops-subj-subject">Subject</Label>
                    <Select id="ops-subj-subject" value={examSubjForm.subject_id} onChange={(e) => setExamSubjForm({ ...examSubjForm, subject_id: e.target.value })}>
                      {subjects.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="ops-subj-date">Exam Date</Label>
                    <Input id="ops-subj-date" type="date" value={examSubjForm.exam_date} onChange={(e) => setExamSubjForm({ ...examSubjForm, exam_date: e.target.value })} />
                  </div>
                  <div>
                    <Label htmlFor="ops-subj-max">Max Marks</Label>
                    <Input id="ops-subj-max" type="number" value={examSubjForm.max_marks} onChange={(e) => setExamSubjForm({ ...examSubjForm, max_marks: Number(e.target.value) })} />
                  </div>
                  <div>
                    <Label htmlFor="ops-subj-pass">Pass Marks</Label>
                    <Input id="ops-subj-pass" type="number" value={examSubjForm.pass_marks} onChange={(e) => setExamSubjForm({ ...examSubjForm, pass_marks: Number(e.target.value) })} />
                  </div>
                  <Button type="submit" variant="secondary" disabled={busy} className="sm:col-span-2">
                    {busy ? "Saving..." : "Add Subject Paper"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Exams & Report Cards</CardTitle>
              <CardDescription>Publish & lock marks to generate official Report Card PDFs</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {exams.map((ex) => (
                <div key={ex.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs">
                  <div>
                    <p className="font-semibold text-sm">{ex.name}</p>
                    <p className="text-[var(--text-muted)] font-mono-num">{ex.start_date} → {ex.end_date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={ex.is_published ? "success" : "warning"}>
                      {ex.is_published ? "Published" : "Draft"}
                    </Badge>
                    {!ex.is_locked && (
                      <Button size="sm" onClick={() => runAction(() => publishAndLockExamAction(ex.id))}>
                        <Lock className="h-3.5 w-3.5" /> Publish & Lock
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              {reportCards.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[var(--text-secondary)]">Generated Report Cards</p>
                  {reportCards.map((rc) => (
                    <div key={rc.id} className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                      <span>{rc.studentName} ({rc.admissionNo}) — {rc.examName} • {rc.percentage}% ({rc.overallGrade})</span>
                      <a href={`/api/pdf/report-card/${rc.id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline">
                        <FileDown className="h-3.5 w-3.5" /> PDF
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: Library */}
      {tab === "library" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Library Catalog ({books.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => addLibraryBookAction(bookForm));
                }}
                className="grid grid-cols-2 gap-2"
              >
                <Input required placeholder="Book Title" value={bookForm.title} onChange={(e) => setBookForm({ ...bookForm, title: e.target.value })} />
                <Input required placeholder="Author" value={bookForm.author} onChange={(e) => setBookForm({ ...bookForm, author: e.target.value })} />
                <Input placeholder="ISBN" value={bookForm.isbn} onChange={(e) => setBookForm({ ...bookForm, isbn: e.target.value })} />
                <Input type="number" min={1} placeholder="Copies" value={bookForm.total_copies} onChange={(e) => setBookForm({ ...bookForm, total_copies: Number(e.target.value) })} />
                <Button type="submit" size="sm" disabled={busy} className="col-span-2"><Plus className="h-3.5 w-3.5" /> Add Book</Button>
              </form>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {books.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold">{b.title}</p>
                      <p className="text-[var(--text-muted)]">{b.author} • {b.shelf_code || b.category}</p>
                    </div>
                    <Badge variant={b.available_copies > 0 ? "success" : "danger"}>
                      {b.available_copies}/{b.total_copies} avail
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Issue & Return Books</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => issueLibraryBookAction(issueForm));
                }}
                className="grid grid-cols-2 gap-2"
              >
                <Select value={issueForm.book_id} onChange={(e) => setIssueForm({ ...issueForm, book_id: e.target.value })}>
                  {books.map((b) => (
                    <option key={b.id} value={b.id}>{b.title}</option>
                  ))}
                </Select>
                <Select value={issueForm.borrower_profile_id} onChange={(e) => setIssueForm({ ...issueForm, borrower_profile_id: e.target.value })}>
                  {borrowers.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name} ({p.role})</option>
                  ))}
                </Select>
                <Button type="submit" size="sm" disabled={busy} className="col-span-2">Issue Book (14 Days)</Button>
              </form>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {issues.map((iss) => (
                  <div key={iss.id} className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold">{iss.bookTitle} → {iss.borrowerName}</p>
                      <p className="text-[var(--text-muted)]">
                        Due {formatShortDate(iss.due_at)} • {iss.status}
                        {iss.fine_paise > 0 ? ` • Fine ${formatCurrencyPaise(iss.fine_paise)}` : ""}
                      </p>
                    </div>
                    {iss.status !== "returned" && (
                      <Button size="sm" variant="secondary" onClick={() => runAction(() => returnLibraryBookAction(iss.id))}>
                        Return
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: Transport */}
      {tab === "transport" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Routes & Stops ({routes.length})</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => createTransportRouteAction(routeForm));
                }}
                className="grid grid-cols-2 gap-2"
              >
                <Input required placeholder="Code (R-05)" value={routeForm.route_code} onChange={(e) => setRouteForm({ ...routeForm, route_code: e.target.value })} />
                <Input required placeholder="Route Name" value={routeForm.name} onChange={(e) => setRouteForm({ ...routeForm, name: e.target.value })} />
                <Input required placeholder="Vehicle No" value={routeForm.vehicle_no} onChange={(e) => setRouteForm({ ...routeForm, vehicle_no: e.target.value })} />
                <Input required placeholder="Driver Name" value={routeForm.driver_name} onChange={(e) => setRouteForm({ ...routeForm, driver_name: e.target.value })} />
                <Button type="submit" size="sm" disabled={busy} className="col-span-2">Add Route</Button>
              </form>

              <div className="space-y-2">
                {routes.map((rt) => (
                  <div key={rt.id} className="rounded-xl bg-[var(--bg-elevated)] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <strong>{rt.route_code} • {rt.name}</strong>
                      <Badge variant="neutral">{rt.status_note}</Badge>
                    </div>
                    <p className="text-[var(--text-muted)]">{rt.vehicle_no} • Driver: {rt.driver_name}</p>
                    <p className="text-[var(--text-secondary)] mt-1">
                      Stops: {stops.filter((s) => s.route_id === rt.id).map((s) => `${s.stop_name} (${s.morning_eta.slice(0, 5)})`).join(" → ") || "None"}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Add Stop & Assign Student</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => createTransportStopAction(stopForm));
                }}
                className="grid grid-cols-2 gap-2"
              >
                <Select value={stopForm.route_id} onChange={(e) => setStopForm({ ...stopForm, route_id: e.target.value })}>
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>{r.route_code} - {r.name}</option>
                  ))}
                </Select>
                <Input required placeholder="Stop Name" value={stopForm.stop_name} onChange={(e) => setStopForm({ ...stopForm, stop_name: e.target.value })} />
                <Input type="time" value={stopForm.morning_eta} onChange={(e) => setStopForm({ ...stopForm, morning_eta: e.target.value })} />
                <Input type="time" value={stopForm.afternoon_eta} onChange={(e) => setStopForm({ ...stopForm, afternoon_eta: e.target.value })} />
                <Button type="submit" size="sm" variant="secondary" disabled={busy} className="col-span-2">Add Stop</Button>
              </form>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => assignTransportAction(assignTrForm));
                }}
                className="space-y-2 pt-3 border-t border-[var(--border-subtle)]"
              >
                <Select value={assignTrForm.student_id} onChange={(e) => setAssignTrForm({ ...assignTrForm, student_id: e.target.value })}>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>{s.first_name} {s.last_name} ({s.admission_no})</option>
                  ))}
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={assignTrForm.route_id} onChange={(e) => setAssignTrForm({ ...assignTrForm, route_id: e.target.value })}>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>{r.route_code}</option>
                    ))}
                  </Select>
                  <Select value={assignTrForm.stop_id} onChange={(e) => setAssignTrForm({ ...assignTrForm, stop_id: e.target.value })}>
                    {stops.map((s) => (
                      <option key={s.id} value={s.id}>{s.stop_name}</option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" size="sm" disabled={busy} className="w-full">Assign Student to Bus</Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: Notices & Events */}
      {tab === "comms" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Publish Notice / Circular</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => publishNoticeAction(noticeForm));
                }}
                className="space-y-2.5"
              >
                <Input required placeholder="Notice Title" value={noticeForm.title} onChange={(e) => setNoticeForm({ ...noticeForm, title: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Select value={noticeForm.category} onChange={(e) => setNoticeForm({ ...noticeForm, category: e.target.value })}>
                    <option value="general">General</option>
                    <option value="academic">Academic</option>
                    <option value="exam">Exam</option>
                    <option value="holiday">Holiday</option>
                    <option value="career">Career / Scholarship</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                  <Select value={noticeForm.target_role} onChange={(e) => setNoticeForm({ ...noticeForm, target_role: e.target.value })}>
                    <option value="">All Roles</option>
                    <option value="student">Students Only</option>
                    <option value="parent">Parents Only</option>
                    <option value="teacher">Teachers Only</option>
                  </Select>
                </div>
                <Textarea required rows={3} placeholder="Notice content..." value={noticeForm.body} onChange={(e) => setNoticeForm({ ...noticeForm, body: e.target.value })} />
                <Button type="submit" size="sm" disabled={busy} className="w-full">Publish Notice</Button>
              </form>
              {notices.map((n) => (
                <div key={n.id} className="flex justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <span className="font-medium">{n.title}</span>
                  <Badge variant="neutral">{n.category}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Events, Clubs & Career Calendar</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runAction(() => createEventAction(eventForm));
                }}
                className="space-y-2.5"
              >
                <Input required placeholder="Event / Scholarship Title" value={eventForm.title} onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Select value={eventForm.event_type} onChange={(e) => setEventForm({ ...eventForm, event_type: e.target.value })}>
                    <option value="school">School Event</option>
                    <option value="club">Club</option>
                    <option value="competition">Olympiad / Competition</option>
                    <option value="scholarship">Scholarship</option>
                    <option value="holiday">Holiday</option>
                  </Select>
                  <Input placeholder="Location" value={eventForm.location} onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })} />
                  <Input type="datetime-local" value={eventForm.starts_at} onChange={(e) => setEventForm({ ...eventForm, starts_at: e.target.value })} />
                  <Input type="datetime-local" value={eventForm.ends_at} onChange={(e) => setEventForm({ ...eventForm, ends_at: e.target.value })} />
                </div>
                <Textarea rows={2} placeholder="Details..." value={eventForm.description} onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })} />
                <Button type="submit" size="sm" variant="secondary" disabled={busy} className="w-full">Publish Event</Button>
              </form>
              {events.map((ev) => (
                <div key={ev.id} className="flex justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <span className="font-medium">{ev.title}</span>
                  <Badge variant="default">{ev.event_type}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: Audit Logs & CSV Exports */}
      {tab === "audit" && (
        <Card>
          <CardHeader className="flex-wrap">
            <div>
              <CardTitle>Audit Logs & Compliance Exports</CardTitle>
              <CardDescription>Formula-injection-safe CSV exports & immutable SHA-256 hash chain</CardDescription>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["students", "attendance", "fees", "audit"] as const).map((t) => (
                <a
                  key={t}
                  href={`/api/admin/export?type=${t}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium hover:border-[var(--accent-primary)]"
                >
                  <FileDown className="h-3.5 w-3.5" /> {t.toUpperCase()} CSV
                </a>
              ))}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 max-h-96 overflow-y-auto">
            {audits.map((a) => (
              <div key={a.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span>
                    <Badge variant="default">{a.action}</Badge>{" "}
                    <strong className="font-mono-num ml-1">{a.table_name}</strong> ({a.actor_role || "system"})
                  </span>
                  <span className="font-mono-num text-[var(--text-muted)]">{formatShortDate(a.created_at)}</span>
                </div>
                <p className="font-mono-num text-[10px] text-[var(--text-muted)] truncate">
                  hash: {a.entry_hash}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 6: School Settings & AI Feature Flag */}
      {tab === "settings" && (
        <Card>
          <CardHeader>
            <CardTitle>School Configuration & Feature Flags</CardTitle>
            <CardDescription>Branding, staff wellbeing messaging hours, and Zero-PII AI opt-in flag</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(() => updateSchoolSettingsAction(settingsForm));
              }}
              className="space-y-4 max-w-xl"
            >
              <div>
                <Label>School Tagline</Label>
                <Input value={settingsForm.tagline} onChange={(e) => setSettingsForm({ ...settingsForm, tagline: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Messaging Window Start</Label>
                  <Input type="time" value={settingsForm.school_hours_start} onChange={(e) => setSettingsForm({ ...settingsForm, school_hours_start: e.target.value })} />
                </div>
                <div>
                  <Label>Messaging Window End</Label>
                  <Input type="time" value={settingsForm.school_hours_end} onChange={(e) => setSettingsForm({ ...settingsForm, school_hours_end: e.target.value })} />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settingsForm.messaging_window_only}
                  onChange={(e) => setSettingsForm({ ...settingsForm, messaging_window_only: e.target.checked })}
                />
                Enforce school-hours messaging window for staff wellbeing
              </label>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={settingsForm.ai_enabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, ai_enabled: e.target.checked })}
                />
                Enable Zero-PII AI study/teacher assistant (also requires server env ENABLE_AI_FEATURES=true)
              </label>
              <Button type="submit" disabled={busy}>Save Settings</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
