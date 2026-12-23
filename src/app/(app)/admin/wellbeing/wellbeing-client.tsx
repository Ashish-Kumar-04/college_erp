"use client";

import React, { useState } from "react";
import { HeartHandshake, Lock, ShieldAlert } from "lucide-react";
import { readCounsellorDetailsAction, updateCounsellorRequestAction } from "../operations/actions";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  role: string;
  moodCounts: Array<{ score: number; count: number }>;
  requests: Array<{
    id: string;
    urgency: string;
    topic: string;
    preferred_slot: string | null;
    status: string;
    created_at: string;
    studentName: string;
    admissionNo: string;
  }>;
}

export function WellbeingClient({ role, moodCounts, requests }: Props) {
  const [revealed, setRevealed] = useState<Record<string, { message: string | null; notes: string | null }>>({});
  const [drafts, setDrafts] = useState<Record<string, { status: "open" | "scheduled" | "resolved"; notes: string }>>({});

  async function handleReveal(id: string) {
    const res = await readCounsellorDetailsAction(id);
    if (res.ok && res.data) {
      setRevealed({ ...revealed, [id]: res.data });
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <HeartHandshake className="h-4 w-4 text-rose-400" /> Student Wellbeing & Counsellor Desk
            </CardTitle>
            <CardDescription>
              Strict access control • Every confidential note read writes a READ_SENSITIVE audit event
            </CardDescription>
          </div>
          <Badge variant="default" className="gap-1">
            <Lock className="h-3 w-3" /> {role}
          </Badge>
        </CardHeader>

        {role === "counsellor" && (
          <CardContent>
            <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Anonymized Campus Mood Check-in Distribution
            </p>
            <div className="grid grid-cols-5 gap-2">
              {moodCounts.map((m) => (
                <div
                  key={m.score}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-center"
                >
                  <p className="text-xs text-[var(--text-muted)]">Score {m.score}/5</p>
                  <p className="text-xl font-bold font-mono-num">{m.count}</p>
                </div>
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>Confidential Counsellor Requests ({requests.length})</CardTitle>
          </div>
          <ShieldAlert className="h-4 w-4 text-amber-400" />
        </CardHeader>
        <CardContent className="space-y-3">
          {requests.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">No requests right now.</p>
          ) : (
            requests.map((req) => {
              const rev = revealed[req.id];
              const dr = drafts[req.id] ?? {
                status: req.status as "open" | "scheduled" | "resolved",
                notes: rev?.notes ?? "",
              };

              return (
                <div
                  key={req.id}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant={req.urgency === "urgent" ? "danger" : "warning"}>
                          {req.urgency}
                        </Badge>
                        <Badge variant={req.status === "resolved" ? "success" : "default"}>
                          {req.status}
                        </Badge>
                        <span className="text-[var(--text-muted)] font-mono-num">
                          {formatShortDate(req.created_at)}
                        </span>
                      </div>
                      <p className="font-semibold text-sm mt-1">
                        {req.topic} — {req.studentName} ({req.admissionNo})
                      </p>
                      {req.preferred_slot && (
                        <p className="text-[var(--text-muted)]">Preferred slot: {req.preferred_slot}</p>
                      )}
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => handleReveal(req.id)}>
                      Audited Decrypt
                    </Button>
                  </div>

                  {rev && (
                    <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 space-y-2">
                      <p>
                        <strong>Student Note:</strong> {rev.message || "—"}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                        <Select
                          value={dr.status}
                          onChange={(e) =>
                            setDrafts({
                              ...drafts,
                              [req.id]: { ...dr, status: e.target.value as "open" | "scheduled" | "resolved" },
                            })
                          }
                        >
                          <option value="open">Open</option>
                          <option value="scheduled">Scheduled</option>
                          <option value="resolved">Resolved</option>
                        </Select>
                        <Textarea
                          rows={2}
                          className="sm:col-span-2 min-h-11"
                          placeholder="Encrypted counsellor session notes..."
                          value={dr.notes}
                          onChange={(e) =>
                            setDrafts({ ...drafts, [req.id]: { ...dr, notes: e.target.value } })
                          }
                        />
                        <Button
                          size="sm"
                          onClick={async () => {
                            const res = await updateCounsellorRequestAction({
                              id: req.id,
                              status: dr.status,
                              notes: dr.notes,
                            });
                            if (res.ok) toast.success(res.message);
                            else toast.error(res.message);
                          }}
                        >
                          Save Case
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
