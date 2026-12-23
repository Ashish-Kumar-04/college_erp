"use client";

import React, { useState } from "react";
import { CalendarClock, FileCheck2, MessageSquare, PlaneTakeoff } from "lucide-react";
import {
  applyChildLeaveAction,
  bookPtmSlotAction,
  cancelPtmSlotAction,
  replyParentThreadAction,
  startParentThreadAction,
  updateConsentAction,
} from "../actions";
import type { LinkedChild } from "@/components/modules/child-switcher";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  profileId: string;
  guardianId: string;
  child: LinkedChild;
  leaves: Array<{ id: string; start_date: string; end_date: string; reason: string; status: string }>;
  ptmSlots: Array<{
    id: string;
    slot_date: string;
    start_time: string;
    end_time: string;
    location_or_link: string;
    status: string;
    bookedByMe: boolean;
    teacherName: string;
  }>;
  consents: Array<{ id: string; consent_type: string; granted: boolean }>;
  threads: Array<{ id: string; subject: string }>;
  messages: Array<{ id: string; thread_id: string; sender_profile_id: string; body: string }>;
  teachers: Array<{ profile_id: string; name: string }>;
}

const CONSENT_TYPES = [
  { key: "dpdp_account", label: "Student Digital Account (DPDP / COPPA)" },
  { key: "field_trip", label: "Annual Science & Museum Field Trip" },
  { key: "photo_media", label: "School Yearbook & Event Photography" },
] as const;

export function ParentConnectClient({
  profileId,
  child,
  leaves,
  ptmSlots,
  consents,
  threads,
  messages,
  teachers,
}: Props) {
  const [leaveForm, setLeaveForm] = useState({
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });
  const [chatForm, setChatForm] = useState({
    teacher_profile_id: teachers[0]?.profile_id || "",
    subject: "",
    message: "",
  });
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<"leave" | "ptm" | "consents" | "chat">("leave");

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Connect — ${child.name}`}
        description={`Submit leave requests, book teacher PTM slots, manage digital consents, and message faculty for Class ${child.classSection}.`}
        icon={<MessageSquare className="h-5 w-5" aria-hidden="true" />}
      />

      <SegmentedTabs
        value={activeTab}
        onChange={setActiveTab}
        items={[
          { key: "leave", label: "Leave Requests", count: leaves.length, icon: <PlaneTakeoff className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "ptm", label: "PTM Slots", count: ptmSlots.length, icon: <CalendarClock className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "consents", label: "Consents", count: CONSENT_TYPES.length, icon: <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "chat", label: "Teacher Chat", count: threads.length, icon: <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" /> },
        ]}
      />

      {/* Leave Application */}
      {activeTab === "leave" && <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <PlaneTakeoff className="h-4 w-4 text-amber-400" /> Leave Application — {child.name}
            </CardTitle>
            <CardDescription>Sent directly to class teacher for approval</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await applyChildLeaveAction({ student_id: child.id, ...leaveForm });
              if (res.ok) {
                toast.success(res.message);
                setLeaveForm({ ...leaveForm, reason: "" });
              } else toast.error(res.message);
            }}
            className="space-y-2.5"
          >
            <div className="grid grid-cols-2 gap-2">
              <Input
                type="date"
                value={leaveForm.start_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })}
              />
              <Input
                type="date"
                value={leaveForm.end_date}
                onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })}
              />
            </div>
            <Textarea
              required
              rows={2}
              placeholder="Reason for absence..."
              value={leaveForm.reason}
              onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
            />
            <Button type="submit" size="sm" className="w-full">
              Submit Leave Request
            </Button>
          </form>

          <div className="space-y-2">
            {leaves.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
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
      </Card>}

      {/* PTM Slot Booking */}
      {activeTab === "ptm" && <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-cyan-400" /> PTM Slot Booking
            </CardTitle>
            <CardDescription>Reserve a 1-on-1 slot with faculty</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {ptmSlots.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No PTM slots published by teachers yet.
            </p>
          ) : (
            ptmSlots.map((slot) => (
              <div
                key={slot.id}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-sm">{slot.teacherName}</p>
                  <p className="font-mono-num text-[var(--text-muted)]">
                    {slot.slot_date} • {slot.start_time.slice(0, 5)}–{slot.end_time.slice(0, 5)} •{" "}
                    {slot.location_or_link}
                  </p>
                </div>
                {slot.status === "available" ? (
                  <Button
                    size="sm"
                    onClick={async () => {
                      const res = await bookPtmSlotAction({ slot_id: slot.id, student_id: child.id });
                      if (res.ok) toast.success(res.message);
                      else toast.error(res.message);
                    }}
                  >
                    Book
                  </Button>
                ) : slot.bookedByMe ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const res = await cancelPtmSlotAction(slot.id);
                      if (res.ok) toast.success(res.message);
                    }}
                  >
                    Booked (Cancel)
                  </Button>
                ) : (
                  <Badge variant="neutral">Booked</Badge>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>}

      {/* Consents & Approvals */}
      {activeTab === "consents" && <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-emerald-400" /> Approvals & Consents
            </CardTitle>
            <CardDescription>Digital trip, photo, and DPDP consent controls</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {CONSENT_TYPES.map((ct) => {
            const curr = consents.find((c) => c.consent_type === ct.key);
            const isGranted = Boolean(curr?.granted);
            return (
              <div
                key={ct.key}
                className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-sm">{ct.label}</p>
                  <Badge variant={isGranted ? "success" : "neutral"} className="mt-1">
                    {isGranted ? "Approved" : "Not Approved"}
                  </Badge>
                </div>
                <Button
                  size="sm"
                  variant={isGranted ? "secondary" : "default"}
                  onClick={async () => {
                    const res = await updateConsentAction({
                      student_id: child.id,
                      consent_type: ct.key,
                      granted: !isGranted,
                    });
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  }}
                >
                  {isGranted ? "Revoke" : "Approve"}
                </Button>
              </div>
            );
          })}
        </CardContent>
      </Card>}

      {/* Moderated Teacher Chat */}
      {activeTab === "chat" && <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[var(--accent-primary)]" /> Teacher Chat
            </CardTitle>
            <CardDescription>Moderated & logged school communication</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await startParentThreadAction({ student_id: child.id, ...chatForm });
              if (res.ok) {
                toast.success(res.message);
                setChatForm({ ...chatForm, subject: "", message: "" });
              } else toast.error(res.message);
            }}
            className="space-y-2"
          >
            <Select
              value={chatForm.teacher_profile_id}
              onChange={(e) => setChatForm({ ...chatForm, teacher_profile_id: e.target.value })}
            >
              {teachers.map((t) => (
                <option key={t.profile_id} value={t.profile_id}>
                  {t.name}
                </option>
              ))}
            </Select>
            <Input
              required
              placeholder="Subject"
              value={chatForm.subject}
              onChange={(e) => setChatForm({ ...chatForm, subject: e.target.value })}
            />
            <Textarea
              required
              rows={2}
              placeholder="Message to teacher..."
              value={chatForm.message}
              onChange={(e) => setChatForm({ ...chatForm, message: e.target.value })}
            />
            <Button type="submit" size="sm" className="w-full">
              Send Message
            </Button>
          </form>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {threads.map((t) => {
              const msgs = messages.filter((m) => m.thread_id === t.id);
              return (
                <div
                  key={t.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs space-y-1.5"
                >
                  <p className="font-semibold">{t.subject}</p>
                  {msgs.map((m) => (
                    <p key={m.id} className="text-[var(--text-secondary)]">
                      <strong>{m.sender_profile_id === profileId ? "You" : "Teacher"}:</strong> {m.body}
                    </p>
                  ))}
                  <div className="flex gap-1.5 pt-1">
                    <Input
                      placeholder="Reply..."
                      value={replyText[t.id] || ""}
                      onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                      className="min-h-8 text-xs"
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        const res = await replyParentThreadAction(t.id, replyText[t.id] || "");
                        if (res.ok) setReplyText({ ...replyText, [t.id]: "" });
                      }}
                    >
                      Send
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>}
    </div>
  );
}
