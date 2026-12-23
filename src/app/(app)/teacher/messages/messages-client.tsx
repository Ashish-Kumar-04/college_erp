"use client";

import React, { useState } from "react";
import { Flag, Send, Plus, MessageSquare } from "lucide-react";
import {
  createTeacherThreadAction,
  flagMessageAction,
  sendThreadMessageAction,
} from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  currentProfileId: string;
  threads: Array<{
    id: string;
    thread_type: string;
    subject: string;
    moderation_status: string;
    is_locked: boolean;
  }>;
  messages: Array<{
    id: string;
    thread_id: string;
    sender_profile_id: string;
    senderName: string;
    senderRole: string;
    body: string;
    reported_at: string | null;
    created_at: string;
  }>;
  recipients: Array<{ id: string; student_id: string; label: string }>;
}

export function MessagesClient({ currentProfileId, threads, messages, recipients }: Props) {
  const [selectedId, setSelectedId] = useState(threads[0]?.id || "");
  const [reply, setReply] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    recipient_profile_id: recipients[0]?.id || "",
    subject: "",
    first_message: "",
  });

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0];
  const threadMsgs = messages.filter((m) => m.thread_id === activeThread?.id);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Card className="lg:col-span-1">
        <CardHeader>
          <div>
            <CardTitle>Threads ({threads.length})</CardTitle>
            <CardDescription>School-hours moderated chats</CardDescription>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setNewOpen(!newOpen)}>
            <Plus className="h-3.5 w-3.5" /> New
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {newOpen && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const rec = recipients.find((r) => r.id === newForm.recipient_profile_id);
                const res = await createTeacherThreadAction({
                  subject: newForm.subject,
                  thread_type: "student_doubt",
                  recipient_profile_id: newForm.recipient_profile_id,
                  student_id: rec?.student_id,
                  first_message: newForm.first_message,
                });
                if (res.ok) {
                  toast.success(res.message);
                  setNewOpen(false);
                  setNewForm({ ...newForm, subject: "", first_message: "" });
                } else toast.error(res.message);
              }}
              className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 space-y-2 mb-3"
            >
              <Select
                value={newForm.recipient_profile_id}
                onChange={(e) => setNewForm({ ...newForm, recipient_profile_id: e.target.value })}
              >
                {recipients.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </Select>
              <Input
                required
                placeholder="Topic / Subject"
                value={newForm.subject}
                onChange={(e) => setNewForm({ ...newForm, subject: e.target.value })}
              />
              <Textarea
                required
                rows={2}
                placeholder="Message..."
                value={newForm.first_message}
                onChange={(e) => setNewForm({ ...newForm, first_message: e.target.value })}
              />
              <Button type="submit" size="sm" className="w-full">
                Start Thread
              </Button>
            </form>
          )}

          {threads.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">No active threads yet.</p>
          ) : (
            threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left rounded-xl border p-3 text-xs transition-colors ${
                  t.id === activeThread?.id
                    ? "border-[var(--accent-primary)] bg-[var(--accent-glow)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{t.subject}</span>
                  <Badge variant={t.moderation_status === "flagged" ? "danger" : "neutral"}>
                    {t.thread_type.replace("_", " ")}
                  </Badge>
                </div>
              </button>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[var(--accent-primary)]" />
            <CardTitle>{activeThread?.subject || "Select a Thread"}</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!activeThread ? (
            <p className="text-xs text-[var(--text-muted)] py-10 text-center">
              Select or start a student doubt / parent thread.
            </p>
          ) : (
            <>
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {threadMsgs.map((m) => {
                  const mine = m.sender_profile_id === currentProfileId;
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-3 text-xs space-y-1 ${
                        mine
                          ? "border-[var(--accent-primary)]/40 bg-[var(--accent-glow)] ml-8"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] mr-8"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">
                          {m.senderName} ({m.senderRole})
                        </span>
                        {!mine && (
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await flagMessageAction(m.id);
                              if (res.ok) toast.success(res.message);
                            }}
                            className="text-[var(--text-muted)] hover:text-amber-400 inline-flex items-center gap-1"
                          >
                            <Flag className="h-3 w-3" /> {m.reported_at ? "Flagged" : "Report"}
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-[var(--text-primary)]">{m.body}</p>
                    </div>
                  );
                })}
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const res = await sendThreadMessageAction({
                    thread_id: activeThread.id,
                    body: reply,
                  });
                  if (res.ok) {
                    setReply("");
                    toast.success("Sent");
                  } else toast.error(res.message);
                }}
                className="flex gap-2"
              >
                <Input
                  required
                  placeholder="Write a reply (respects school-hours policy)..."
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                />
                <Button type="submit">
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
