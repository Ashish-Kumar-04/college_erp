"use client";

import React, { useState } from "react";
import { Camera, FileUp, CheckCircle2, Sparkles } from "lucide-react";
import { compressHomeworkFile } from "@/lib/offline/image-compress";
import { submitHomeworkAction } from "../actions";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "sonner";

interface HomeworkItem {
  id: string;
  title: string;
  description: string;
  due_at: string;
  max_marks: number;
  subjectName: string;
  submission: {
    status: string;
    submitted_at: string;
    is_late: boolean;
    marks_obtained: number | null;
    feedback: string | null;
  } | null;
}

export function StudentHomeworkClient({ items }: { items: HomeworkItem[] }) {
  const [activeItem, setActiveItem] = useState<HomeworkItem | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);

  async function handleFileSelect(list: FileList | null) {
    if (!list || list.length === 0) return;
    const processed: File[] = [];
    for (const raw of Array.from(list).slice(0, 4)) {
      const compressed = await compressHomeworkFile(raw);
      processed.push(compressed);
    }
    setFiles((prev) => [...prev, ...processed].slice(0, 5));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!activeItem || files.length === 0) {
      toast.error("Capture a photo or attach a PDF first");
      return;
    }

    setUploading(true);
    try {
      const fileIds: string[] = [];
      for (const f of files) {
        const signRes = await fetch("/api/storage/signed-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bucket: "homework-submissions",
            filename: f.name,
            mime_type: f.type || "image/webp",
            size_bytes: f.size,
            entity_type: "homework_submission",
            entity_id: activeItem.id,
          }),
        });
        const signData = (await signRes.json()) as {
          fileId?: string;
          signedUrl?: string;
          error?: string;
        };
        if (!signRes.ok || !signData.signedUrl || !signData.fileId) {
          throw new Error(signData.error || "Failed to get upload URL");
        }

        const putRes = await fetch(signData.signedUrl, {
          method: "PUT",
          headers: { "Content-Type": f.type || "image/webp" },
          body: f,
        });
        if (!putRes.ok) throw new Error("Storage upload failed");
        fileIds.push(signData.fileId);
      }

      const res = await submitHomeworkAction({
        assignment_id: activeItem.id,
        note,
        file_ids: fileIds,
      });

      if (!res.ok) throw new Error(res.message);
      toast.success(res.message);
      setActiveItem(null);
      setFiles([]);
      setNote("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Homework & Assignments</CardTitle>
            <CardDescription>
              Auto-compresses camera scans to WebP (&lt;150 KB) • Earn +25 XP for on-time turn-ins
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {items.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-8 text-center">
              No homework assigned right now. Enjoy your free time!
            </p>
          ) : (
            items.map((hw) => (
              <div
                key={hw.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="default">{hw.subjectName}</Badge>
                      <span className="text-xs font-mono-num text-[var(--text-muted)]">
                        Due {formatShortDate(hw.due_at)}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold mt-1">{hw.title}</h3>
                  </div>

                  {hw.submission ? (
                    <Badge variant={hw.submission.status === "graded" ? "success" : "default"}>
                      {hw.submission.status === "graded"
                        ? `Graded: ${hw.submission.marks_obtained}/${hw.max_marks}`
                        : "Submitted"}
                    </Badge>
                  ) : (
                    <Button size="sm" onClick={() => setActiveItem(hw)}>
                      <Camera className="h-4 w-4" /> Submit Work
                    </Button>
                  )}
                </div>

                {hw.description && (
                  <p className="text-xs text-[var(--text-secondary)]">{hw.description}</p>
                )}

                {hw.submission?.feedback && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-300">
                    <strong>Teacher Feedback:</strong> {hw.submission.feedback}
                  </div>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Camera Scan & Upload Bottom Sheet */}
      <Drawer
        open={Boolean(activeItem)}
        onOpenChange={(o) => {
          if (!o) {
            setActiveItem(null);
            setFiles([]);
          }
        }}
      >
        <DrawerContent>
          {activeItem && (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <DrawerTitle>Submit: {activeItem.title}</DrawerTitle>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {activeItem.subjectName} • Auto-optimized WebP / PDF upload
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--accent-primary)]/50 bg-[var(--accent-glow)] p-4 cursor-pointer text-xs font-medium">
                  <Camera className="h-6 w-6 text-[var(--accent-primary)]" />
                  <span>Camera Scan</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                  />
                </label>

                <label className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] p-4 cursor-pointer text-xs font-medium">
                  <FileUp className="h-6 w-6 text-[var(--text-secondary)]" />
                  <span>Pick Photo / PDF</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFileSelect(e.target.files)}
                  />
                </label>
              </div>

              {files.length > 0 && (
                <div className="space-y-1.5">
                  {files.map((f, idx) => (
                    <div
                      key={`${f.name}-${idx}`}
                      className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                    >
                      <span className="truncate max-w-[220px] flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        {f.name}
                      </span>
                      <span className="font-mono-num text-[var(--text-muted)]">
                        {Math.round(f.size / 1024)} KB
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <Textarea
                rows={2}
                placeholder="Optional note for teacher (e.g. Completed all diagrams)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />

              <Button type="submit" disabled={uploading || files.length === 0} className="w-full">
                <Sparkles className="h-4 w-4" />
                {uploading ? "Compressing & Uploading..." : "Turn In Assignment"}
              </Button>
            </form>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}
