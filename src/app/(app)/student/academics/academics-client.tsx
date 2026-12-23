"use client";

import React, { useMemo, useState } from "react";
import { Award, Search, ExternalLink, FileDown, CheckCircle2, Sparkles, BookOpen } from "lucide-react";
import { PageHeader } from "@/components/ui/page-header";
import { SegmentedTabs } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface MarkRow {
  id: string;
  examName: string;
  subjectName: string;
  subjectCode: string;
  marksObtained: number;
  maxMarks: number;
  pct: number;
  isAbsent: boolean;
  gradeLetter: string;
}

interface MaterialRow {
  id: string;
  title: string;
  description: string;
  material_type: string;
  unit_name: string | null;
  external_url: string | null;
  file_id: string | null;
  subjectName: string;
}

export function StudentAcademicsClient({
  marks,
  materials,
  syllabus,
  exams,
}: {
  marks: MarkRow[];
  materials: MaterialRow[];
  syllabus: Array<{ id: string; unit_title: string; status: string; subjectName: string }>;
  exams: Array<{ id: string; name: string; exam_type: string; start_date: string; end_date: string }>;
}) {
  const [matSearch, setMatSearch] = useState("");
  const [tab, setTab] = useState<"marks" | "vault" | "syllabus">("marks");

  const strengths = useMemo(
    () => marks.filter((m) => !m.isAbsent && m.pct >= 80),
    [marks]
  );
  const focusAreas = useMemo(
    () => marks.filter((m) => !m.isAbsent && m.pct < 70),
    [marks]
  );
  const overallAvg = useMemo(() => {
    if (marks.length === 0) return 0;
    return Math.round(marks.reduce((acc, m) => acc + m.pct, 0) / marks.length);
  }, [marks]);

  const filteredMaterials = useMemo(() => {
    const q = matSearch.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter((m) =>
      `${m.title} ${m.subjectName} ${m.unit_name ?? ""} ${m.material_type}`.toLowerCase().includes(q)
    );
  }, [materials, matSearch]);

  async function openPrivateFile(fileId: string) {
    const res = await fetch(`/api/storage/signed-url?fileId=${encodeURIComponent(fileId)}`);
    const data = (await res.json()) as { url?: string; error?: string };
    if (res.ok && data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    } else {
      toast.error(data.error || "Could not open file");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academics & Study Vault"
        description="Track published exam scores, subject strengths, teacher notes, and syllabus completion."
        icon={<Award className="h-5 w-5" aria-hidden="true" />}
        badge={<Badge variant="default">Avg: {overallAvg}%</Badge>}
      />

      <SegmentedTabs
        value={tab}
        onChange={setTab}
        items={[
          { key: "marks", label: "Marks & Insights", count: marks.length, icon: <Award className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "vault", label: "Study Vault", count: materials.length, icon: <BookOpen className="h-3.5 w-3.5" aria-hidden="true" /> },
          { key: "syllabus", label: "Syllabus", count: syllabus.length, icon: <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> },
        ]}
      />

      {/* Marks & Subject Progress Chart */}
      {tab === "marks" && <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[var(--accent-primary)]" /> Published Marks & Progress
            </CardTitle>
            <CardDescription>
              Overall Published Average: <strong className="font-mono-num">{overallAvg}%</strong>
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {exams.map((ex) => (
              <Badge key={ex.id} variant="neutral">
                {ex.name}
              </Badge>
            ))}
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {marks.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">
              No published exam marks yet.
            </p>
          ) : (
            <>
              <div className="space-y-2.5">
                {marks.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-sm">
                        {m.subjectName} <span className="text-[var(--text-muted)]">({m.examName})</span>
                      </span>
                      <div className="flex items-center gap-2 font-mono-num">
                        <span>
                          {m.isAbsent ? "Absent" : `${m.marksObtained}/${m.maxMarks} (${m.pct}%)`}
                        </span>
                        <Badge variant={m.pct >= 80 ? "success" : "default"}>{m.gradeLetter}</Badge>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all"
                        style={{ width: `${m.isAbsent ? 0 : m.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-emerald-300 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> Your Strengths
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {strengths.length > 0
                      ? strengths.map((s) => `${s.subjectName} (${s.pct}%)`).join(" • ")
                      : "Keep building momentum — scores ≥80% appear here!"}
                  </p>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-amber-300">Focus Areas</p>
                  <p className="text-[var(--text-secondary)]">
                    {focusAreas.length > 0
                      ? focusAreas.map((s) => `${s.subjectName} (${s.pct}%)`).join(" • ")
                      : "Awesome balance! No subjects currently below 70%."}
                  </p>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>}

      {/* Study Material Library */}
      {tab === "vault" && <Card>
        <CardHeader className="flex-wrap gap-3">
          <div>
            <CardTitle>Study Material Library</CardTitle>
            <CardDescription>Notes, video links, and previous question papers</CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-3.5" />
            <Input
              placeholder="Search notes, units..."
              value={matSearch}
              onChange={(e) => setMatSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent>
          {filteredMaterials.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">No study materials found.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredMaterials.map((mat) => (
                <div
                  key={mat.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <Badge variant="default">{mat.material_type.replace("_", " ")}</Badge>
                    <span className="text-[var(--text-muted)]">{mat.subjectName}</span>
                  </div>
                  <p className="font-semibold text-sm">{mat.title}</p>
                  {mat.unit_name && <p className="text-xs text-[var(--text-muted)]">{mat.unit_name}</p>}
                  <div className="flex gap-2 pt-1">
                    {mat.external_url && (
                      <a
                        href={mat.external_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[var(--accent-primary)] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" /> Open Link
                      </a>
                    )}
                    {mat.file_id && (
                      <Button size="sm" variant="secondary" onClick={() => openPrivateFile(mat.file_id!)}>
                        <FileDown className="h-3.5 w-3.5" /> Download
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>}

      {/* Syllabus Checklist */}
      {tab === "syllabus" && (
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Syllabus Checklist</CardTitle>
              <CardDescription>Unit-by-unit completion across subjects</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {syllabus.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-6 text-center">No syllabus units posted yet.</p>
            ) : (
              syllabus.map((unit) => (
                <div
                  key={unit.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3 py-2 text-xs"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2
                      className={`h-4 w-4 ${
                        unit.status === "completed" ? "text-emerald-400" : "text-[var(--text-muted)]"
                      }`}
                    />
                    <span>
                      <strong>{unit.subjectName}:</strong> {unit.unit_title}
                    </span>
                  </span>
                  <Badge variant={unit.status === "completed" ? "success" : "neutral"}>
                    {unit.status.replace("_", " ")}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
