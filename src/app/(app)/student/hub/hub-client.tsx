"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  IdCard,
  MessageSquare,
  HeartHandshake,
  Shield,
  BookOpen,
  Bus,
  Wallet,
  Sparkles,
  Download,
  RefreshCw,
} from "lucide-react";
import {
  createCounsellorRequestAction,
  createStudentDoubtAction,
  exportMyDataAction,
  replyStudentThreadAction,
  toggleEventSignupAction,
  updateStudentPrefsAction,
} from "../actions";
import { cacheStudentValue } from "@/lib/offline/student-cache";
import { usePreferences } from "@/components/providers";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

type HubTab = "badges" | "campus" | "doubts" | "wellbeing" | "privacy";

interface Props {
  profile: {
    id: string;
    full_name: string;
    email: string;
    theme: "dark" | "light";
    accent_color: "indigo" | "emerald" | "rose" | "amber" | "cyan";
    leaderboard_opt_in: boolean;
    xp_points: number;
    current_streak: number;
  };
  idCard: {
    studentId: string;
    schoolName: string;
    schoolCode: string;
    admissionNo: string;
    fullName: string;
    classSection: string;
    rollNo: number;
    dob: string;
    bloodGroup: string;
    house: string;
  };
  badges: Array<{ id: string; name: string; description: string; xp_reward: number; context_note: string | null }>;
  leaderboard: Array<{ rank: number; profile_id: string; display_name: string; xp_points: number; current_streak: number }>;
  events: Array<{
    id: string;
    title: string;
    description: string;
    event_type: string;
    starts_at: string;
    location: string | null;
    signedUp: boolean;
  }>;
  libraryIssues: Array<{ id: string; title: string; author: string; due_at: string; status: string; fine_paise: number }>;
  invoices: Array<{
    id: string;
    invoice_no: string;
    title: string;
    due_date: string;
    total_paise: number;
    paid_paise: number;
    status: string;
  }>;
  transport: {
    route: { route_code?: string; name?: string; vehicle_no?: string; status_note?: string } | null;
    stop: { stop_name?: string; morning_eta?: string; afternoon_eta?: string } | null;
  } | null;
  threads: Array<{ id: string; subject: string; thread_type: string }>;
  messages: Array<{ id: string; thread_id: string; sender_profile_id: string; body: string }>;
  teachers: Array<{ profile_id: string; name: string }>;
  checkins: Array<{ id: string; mood_score: number; mood_tag: string | null; checkin_date: string }>;
  counsellorReqs: Array<{ id: string; urgency: string; topic: string; status: string; created_at: string }>;
  consents: Array<{ id: string; consent_type: string; granted: boolean; granted_at: string | null }>;
}

export function StudentHubClient({
  profile,
  idCard,
  badges,
  leaderboard,
  events,
  libraryIssues,
  invoices,
  transport,
  threads,
  messages,
  teachers,
  checkins,
  counsellorReqs,
  consents,
}: Props) {
  const [tab, setTab] = useState<HubTab>("badges");
  const [flipped, setFlipped] = useState(false);
  const { setMode, setAccent } = usePreferences();

  const [optIn, setOptIn] = useState(profile.leaderboard_opt_in);
  const [selectedAccent, setSelectedAccent] = useState(profile.accent_color);
  const [selectedTheme, setSelectedTheme] = useState(profile.theme);

  const [doubtForm, setDoubtForm] = useState({
    teacher_profile_id: teachers[0]?.profile_id || "",
    subject: "",
    question: "",
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const [counsellorForm, setCounsellorForm] = useState({
    urgency: "normal",
    topic: "",
    preferred_slot: "",
    message: "",
  });

  useEffect(() => {
    cacheStudentValue("student:id-card", idCard);
  }, [idCard]);

  async function savePrefs(nextOptIn: boolean, nextAccent = selectedAccent, nextTheme = selectedTheme) {
    setOptIn(nextOptIn);
    setSelectedAccent(nextAccent);
    setSelectedTheme(nextTheme);
    setAccent(nextAccent);
    setMode(nextTheme);

    const res = await updateStudentPrefsAction({
      leaderboard_opt_in: nextOptIn,
      accent_color: nextAccent,
      theme: nextTheme,
    });
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  async function handleExportData() {
    const res = await exportMyDataAction();
    if (!res.ok || !res.data) {
      toast.error(res.message);
      return;
    }
    const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `schoolos-my-data-${idCard.admissionNo}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Downloaded your personal data export");
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Hub"
        description="Your digital ID card, effort badges, campus clubs, doubts Q&A, wellbeing check-ins, and DPDP data controls."
        icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
        badge={<Badge variant="default">{profile.xp_points} XP</Badge>}
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "badges", label: "Badges & Board", count: badges.length, icon: <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "campus", label: "ID, Clubs & Life", count: events.length, icon: <IdCard className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "doubts", label: "Doubts Q&A", count: threads.length, icon: <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "wellbeing", label: "Wellbeing", icon: <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "privacy", label: "My Data & Prefs", icon: <Shield className="h-3.5 w-3.5" aria-hidden="true" /> },
        ]}
      />

      {/* TAB 1: Badges & Opt-In Leaderboard */}
      {tab === "badges" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Achievements & Badges ({badges.length})</CardTitle>
                <CardDescription>Earned through attendance streaks & on-time work</CardDescription>
              </div>
              <Trophy className="h-4 w-4 text-amber-400" />
            </CardHeader>
            <CardContent className="space-y-2.5">
              {badges.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-4">
                  Turn in homework on time and keep your streak going to unlock badges!
                </p>
              ) : (
                badges.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-sm text-amber-300">{b.name}</p>
                      <p className="text-[var(--text-secondary)]">{b.description}</p>
                    </div>
                    <Badge variant="warning">+{b.xp_reward} XP</Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-wrap">
              <div>
                <CardTitle>Class Effort Board (Opt-In Only)</CardTitle>
                <CardDescription>Celebrates positive effort — never ranks or shames anyone</CardDescription>
              </div>
              <label className="flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={optIn}
                  onChange={(e) => savePrefs(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
                Opt-in
              </label>
            </CardHeader>
            <CardContent>
              {!optIn ? (
                <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
                  You&apos;re currently private. Toggle <strong>Opt-in</strong> above to share your XP & streak
                  with opted-in classmates.
                </p>
              ) : leaderboard.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">
                  Opted in! Refresh or wait for classmates to opt in.
                </p>
              ) : (
                <div className="space-y-2">
                  {leaderboard.map((row) => (
                    <div
                      key={row.profile_id}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                        row.profile_id === profile.id
                          ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="font-mono-num font-bold text-[var(--accent-primary)]">#{row.rank}</span>
                        <span className="font-semibold text-sm">{row.display_name}</span>
                      </span>
                      <span className="font-mono-num">
                        {row.xp_points} XP • 🔥 {row.current_streak}d
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 2: Digital QR ID Card, Clubs/Career, Library, Transport, Fee Status */}
      {tab === "campus" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Flip Digital ID Card */}
            <motion.div
              whileTap={{ scale: 0.98 }}
              onClick={() => setFlipped(!flipped)}
              className="cursor-pointer rounded-3xl border border-[var(--accent-primary)]/40 bg-gradient-to-br from-[#141428] via-[#111115] to-[#09090B] p-6 space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-[var(--accent-primary)] font-semibold">
                    {idCard.schoolName}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">Digital Student ID • Tap to flip</p>
                </div>
                <RefreshCw className="h-4 w-4 text-[var(--text-muted)]" />
              </div>

              {!flipped ? (
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold">{idCard.fullName}</h3>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {idCard.classSection} • Roll #{idCard.rollNo}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2 text-xs font-mono-num">
                    <Badge variant="default">{idCard.admissionNo}</Badge>
                    <Badge variant="neutral">House: {idCard.house}</Badge>
                    <Badge variant="danger">Blood: {idCard.bloodGroup}</Badge>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 text-xs text-[var(--text-secondary)]">
                  <p><strong>DOB:</strong> <span className="font-mono-num">{idCard.dob}</span></p>
                  <p>
                    <strong>Bus Stop:</strong>{" "}
                    {transport?.stop?.stop_name
                      ? `${transport.stop.stop_name} (${transport.route?.route_code})`
                      : "Self / Walk"}
                  </p>
                  <p className="text-[var(--text-muted)] pt-1">
                    Download official QR-verified PDF ID card below.
                  </p>
                </div>
              )}

              <div className="pt-2" onClick={(e) => e.stopPropagation()}>
                <a
                  href={`/api/pdf/student/${idCard.studentId}?type=id_card`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> Download QR ID Card (PDF)
                </a>
              </div>
            </motion.div>

            {/* Transport + Library + Read-Only Fee Status */}
            <div className="space-y-3">
              <Card className="p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Bus className="h-4 w-4 text-cyan-400" /> Transport Info
                  </span>
                  <Badge variant="neutral">{transport?.route?.status_note || "N/A"}</Badge>
                </div>
                {transport?.route ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Route <strong>{transport.route.route_code}</strong> ({transport.route.name}) • Stop:{" "}
                    <strong>{transport.stop?.stop_name}</strong> • Pickup{" "}
                    <span className="font-mono-num">{transport.stop?.morning_eta?.slice(0, 5)}</span>
                  </p>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">No school transport assigned.</p>
                )}
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-emerald-400" /> Library Books ({libraryIssues.length})
                  </span>
                </div>
                {libraryIssues.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No books currently issued.</p>
                ) : (
                  libraryIssues.map((li) => (
                    <p key={li.id} className="text-xs text-[var(--text-secondary)]">
                      {li.title} — Due {formatShortDate(li.due_at)} ({li.status})
                    </p>
                  ))
                )}
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold inline-flex items-center gap-1.5">
                    <Wallet className="h-4 w-4 text-amber-400" /> Fee Status (Read-Only)
                  </span>
                </div>
                {invoices.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">No fee invoices.</p>
                ) : (
                  invoices.slice(0, 2).map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between text-xs py-1">
                      <span>{inv.title}</span>
                      <Badge variant={inv.status === "paid" ? "success" : "warning"}>
                        {formatCurrencyPaise(inv.total_paise)} • {inv.status}
                      </Badge>
                    </div>
                  ))
                )}
              </Card>
            </div>
          </div>

          {/* Clubs, Events & Career Corner */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--accent-primary)]" /> Clubs, Events & Career Corner
                </CardTitle>
                <CardDescription>Join clubs, olympiads, scholarships & school events</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {events.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="default">{ev.event_type}</Badge>
                      <span className="text-[11px] font-mono-num text-[var(--text-muted)]">
                        {formatShortDate(ev.starts_at)}
                      </span>
                    </div>
                    <p className="font-semibold text-sm mt-1.5">{ev.title}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">{ev.description}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={ev.signedUp ? "secondary" : "default"}
                    onClick={async () => {
                      const res = await toggleEventSignupAction(ev.id);
                      if (res.ok) toast.success(res.message);
                      else toast.error(res.message);
                    }}
                  >
                    {ev.signedUp ? "Registered ✓" : "Sign Up"}
                  </Button>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 3: Doubts Q&A */}
      {tab === "doubts" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>Ask a Teacher</CardTitle>
              <CardDescription>Direct, moderated Q&A thread</CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createStudentDoubtAction(doubtForm);
                  if (res.ok) {
                    toast.success(res.message);
                    setDoubtForm({ ...doubtForm, subject: "", question: "" });
                  } else toast.error(res.message);
                }}
                className="space-y-3"
              >
                <Select
                  value={doubtForm.teacher_profile_id}
                  onChange={(e) => setDoubtForm({ ...doubtForm, teacher_profile_id: e.target.value })}
                >
                  {teachers.map((t) => (
                    <option key={t.profile_id} value={t.profile_id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
                <Input
                  required
                  placeholder="Topic (e.g. Concave Mirror Sign Convention)"
                  value={doubtForm.subject}
                  onChange={(e) => setDoubtForm({ ...doubtForm, subject: e.target.value })}
                />
                <Textarea
                  required
                  rows={3}
                  placeholder="Write your question clearly..."
                  value={doubtForm.question}
                  onChange={(e) => setDoubtForm({ ...doubtForm, question: e.target.value })}
                />
                <Button type="submit" className="w-full">
                  Send Question
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>My Q&A Threads ({threads.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {threads.map((t) => {
                const msgs = messages.filter((m) => m.thread_id === t.id);
                return (
                  <div
                    key={t.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-2"
                  >
                    <p className="font-semibold text-sm">{t.subject}</p>
                    <div className="space-y-1 max-h-36 overflow-y-auto text-xs">
                      {msgs.map((m) => (
                        <p key={m.id} className="text-[var(--text-secondary)]">
                          <strong>{m.sender_profile_id === profile.id ? "You" : "Teacher"}:</strong>{" "}
                          {m.body}
                        </p>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Reply..."
                        value={replyText[t.id] || ""}
                        onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                        className="min-h-9 text-xs"
                      />
                      <Button
                        size="sm"
                        onClick={async () => {
                          const res = await replyStudentThreadAction(t.id, replyText[t.id] || "");
                          if (res.ok) {
                            setReplyText({ ...replyText, [t.id]: "" });
                            toast.success("Sent");
                          }
                        }}
                      >
                        Send
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: Wellbeing & Counsellor */}
      {tab === "wellbeing" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Talk to School Counsellor</CardTitle>
                <CardDescription>
                  Strictly confidential — encrypted & accessible only to you and the counsellor
                </CardDescription>
              </div>
              <HeartHandshake className="h-4 w-4 text-rose-400" />
            </CardHeader>
            <CardContent>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await createCounsellorRequestAction(counsellorForm);
                  if (res.ok) {
                    toast.success(res.message);
                    setCounsellorForm({ urgency: "normal", topic: "", preferred_slot: "", message: "" });
                  } else toast.error(res.message);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Urgency</Label>
                    <Select
                      value={counsellorForm.urgency}
                      onChange={(e) => setCounsellorForm({ ...counsellorForm, urgency: e.target.value })}
                    >
                      <option value="normal">Normal</option>
                      <option value="soon">Soon</option>
                      <option value="urgent">Urgent</option>
                    </Select>
                  </div>
                  <div>
                    <Label>Preferred Time</Label>
                    <Input
                      placeholder="Thu 11:00 AM"
                      value={counsellorForm.preferred_slot}
                      onChange={(e) => setCounsellorForm({ ...counsellorForm, preferred_slot: e.target.value })}
                    />
                  </div>
                </div>
                <Input
                  required
                  placeholder="Topic (e.g. Exam Stress / Time Management)"
                  value={counsellorForm.topic}
                  onChange={(e) => setCounsellorForm({ ...counsellorForm, topic: e.target.value })}
                />
                <Textarea
                  required
                  rows={3}
                  placeholder="Share what's on your mind (encrypted at rest)..."
                  value={counsellorForm.message}
                  onChange={(e) => setCounsellorForm({ ...counsellorForm, message: e.target.value })}
                />
                <Button type="submit" className="w-full">
                  Send Confidential Request
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Exam Calm & Recent Moods</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3 space-y-1">
                <p className="font-semibold text-cyan-300">25/5 Focus & Break Reminder</p>
                <p className="text-[var(--text-secondary)]">
                  Study for 25 minutes, then step away from screens for 5 minutes to hydrate and stretch.
                </p>
              </div>
              {checkins.map((c) => (
                <div key={c.id} className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
                  <span>{c.checkin_date}</span>
                  <Badge variant="neutral">Score {c.mood_score}/5 ({c.mood_tag || "logged"})</Badge>
                </div>
              ))}
              {counsellorReqs.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] px-3 py-2">
                  <span>{r.topic}</span>
                  <Badge variant="default">{r.status}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 5: My Data & Privacy + Theme Preferences */}
      {tab === "privacy" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>My Data & Privacy Transparency</CardTitle>
                <CardDescription>Zero third-party ad trackers • Full DPDP/GDPR visibility</CardDescription>
              </div>
              <Shield className="h-4 w-4 text-emerald-400" />
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <p className="text-[var(--text-secondary)]">
                SchoolOS stores only your academic enrollment, attendance, assignments, published marks,
                consents, and encrypted emergency/wellbeing records.
              </p>
              <div className="space-y-1.5">
                {consents.map((c) => (
                  <div key={c.id} className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2">
                    <span className="font-mono-num">{c.consent_type}</span>
                    <Badge variant={c.granted ? "success" : "danger"}>
                      {c.granted ? "Granted" : "Revoked"}
                    </Badge>
                  </div>
                ))}
              </div>
              <Button variant="secondary" onClick={handleExportData} className="w-full">
                <Download className="h-4 w-4" /> Export My Data (JSON)
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Theme & Accent Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Accent Color</Label>
                <Select
                  value={selectedAccent}
                  onChange={(e) =>
                    savePrefs(optIn, e.target.value as typeof selectedAccent, selectedTheme)
                  }
                >
                  <option value="indigo">Electric Indigo</option>
                  <option value="emerald">Emerald</option>
                  <option value="rose">Neon Rose</option>
                  <option value="amber">Solar Amber</option>
                  <option value="cyan">Cyber Cyan</option>
                </Select>
              </div>
              <div>
                <Label>Display Mode</Label>
                <Select
                  value={selectedTheme}
                  onChange={(e) =>
                    savePrefs(optIn, selectedAccent, e.target.value as "dark" | "light")
                  }
                >
                  <option value="dark">OLED Dark (Default)</option>
                  <option value="light">Light Mode</option>
                </Select>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
