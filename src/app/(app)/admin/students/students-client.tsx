"use client";

import React, { useMemo, useState } from "react";
import { Search, Upload, FileBadge, Shield, IdCard, FileText } from "lucide-react";
import { readStudentSensitiveAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer";
import { toast } from "sonner";

interface StudentRow {
  id: string;
  admission_no: string | null;
  first_name: string | null;
  last_name: string | null;
  status: string | null;
  class_id: string | null;
  section_id: string | null;
  roll_no: number | null;
}

export function StudentsClient({
  students,
  sections,
}: {
  students: StudentRow[];
  sections: Array<{ id: string; label: string }>;
}) {
  const [query, setQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState("all");
  const [selected, setSelected] = useState<StudentRow | null>(null);
  const [sensitiveInfo, setSensitiveInfo] = useState<Record<string, string | null> | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);

  const sectionMap = useMemo(() => new Map(sections.map((s) => [s.id, s.label])), [sections]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (sectionFilter !== "all" && s.section_id !== sectionFilter) return false;
      if (!q) return true;
      const full = `${s.first_name ?? ""} ${s.last_name ?? ""} ${s.admission_no ?? ""}`.toLowerCase();
      return full.includes(q);
    });
  }, [students, query, sectionFilter]);

  async function handleReadSensitive(studentId: string) {
    const res = await readStudentSensitiveAction(studentId);
    if (res.ok && res.record) {
      setSensitiveInfo(res.record as Record<string, string | null>);
      toast.success("Audited sensitive record read logged");
    } else {
      toast.error(res.message || "Could not read sensitive fields");
    }
  }

  async function handleBulkImport() {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      toast.error("Paste CSV header + at least 1 data row");
      return;
    }

    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      const obj: Record<string, string> = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] ?? "";
      });
      return obj;
    });

    setImporting(true);
    try {
      const res = await fetch("/api/admin/students/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rows }),
      });
      const data = (await res.json()) as {
        imported?: number;
        errors?: Array<{ row: number; message: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Import failed");

      toast.success(`Imported ${data.imported ?? 0} students (${data.errors?.length ?? 0} errors)`);
      if (data.errors && data.errors.length > 0) {
        toast.warning(`Row ${data.errors[0].row}: ${data.errors[0].message}`);
      }
      setCsvOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "CSV import failed");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>Student Directory ({filtered.length})</CardTitle>
            <CardDescription>
              Zero-leak directory view • Generate QR ID Cards, Bonafide & TC PDFs server-side
            </CardDescription>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setCsvOpen(true)}>
            <Upload className="h-4 w-4" /> Bulk CSV Import
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
              <Input
                placeholder="Search by student name or admission no..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
              <option value="all">All Sections</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </Select>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] overflow-hidden">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-elevated)]/40 px-4 py-3 hover:bg-[var(--bg-elevated)] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelected(s);
                    setSensitiveInfo(null);
                  }}
                  className="text-left flex-1 min-w-[200px]"
                >
                  <p className="text-sm font-semibold">
                    {s.first_name} {s.last_name}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] font-mono-num">
                    {s.admission_no} • {s.section_id ? sectionMap.get(s.section_id) : "Unassigned"} • Roll{" "}
                    {s.roll_no ?? "-"}
                  </p>
                </button>

                <div className="flex items-center gap-2">
                  <Badge variant={s.status === "active" ? "success" : "neutral"}>{s.status}</Badge>
                  <a
                    href={`/api/pdf/student/${s.id}?type=id_card`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs hover:border-[var(--accent-primary)]"
                  >
                    <IdCard className="h-3.5 w-3.5" /> ID Card
                  </a>
                  <a
                    href={`/api/pdf/student/${s.id}?type=bonafide`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs hover:border-[var(--accent-primary)]"
                  >
                    <FileBadge className="h-3.5 w-3.5" /> Bonafide
                  </a>
                  <a
                    href={`/api/pdf/student/${s.id}?type=tc`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs hover:border-[var(--accent-primary)]"
                  >
                    <FileText className="h-3.5 w-3.5" /> TC
                  </a>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Student Detail Drawer */}
      <Drawer open={Boolean(selected)} onOpenChange={(o) => !o && setSelected(null)}>
        <DrawerContent>
          {selected && (
            <div className="space-y-4">
              <DrawerTitle>
                {selected.first_name} {selected.last_name}
              </DrawerTitle>
              <p className="text-xs text-[var(--text-muted)] font-mono-num">
                Admission No: {selected.admission_no} •{" "}
                {selected.section_id ? sectionMap.get(selected.section_id) : "Unassigned"}
              </p>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium flex items-center gap-1.5">
                    <Shield className="h-4 w-4 text-[var(--accent-primary)]" /> Protected PII Fields
                  </span>
                  <Button size="sm" variant="secondary" onClick={() => handleReadSensitive(selected.id)}>
                    Audited Reveal
                  </Button>
                </div>
                {sensitiveInfo ? (
                  <pre className="text-xs font-mono-num text-[var(--text-secondary)] overflow-x-auto">
                    {JSON.stringify(sensitiveInfo, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    Encrypted fields hidden by default. Every reveal logs a READ_SENSITIVE audit event.
                  </p>
                )}
              </div>
            </div>
          )}
        </DrawerContent>
      </Drawer>

      {/* Bulk CSV Import Drawer */}
      <Drawer open={csvOpen} onOpenChange={setCsvOpen}>
        <DrawerContent>
          <div className="space-y-4">
            <DrawerTitle>Bulk Student CSV Import</DrawerTitle>
            <p className="text-xs text-[var(--text-secondary)]">
              Header columns:{" "}
              <code className="font-mono-num text-[var(--accent-primary)]">
                admission_no,first_name,last_name,date_of_birth,gender,section_id,roll_no,student_email,guardian_name,guardian_email,guardian_phone
              </code>
            </p>
            <Textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`admission_no,first_name,last_name,date_of_birth,gender,section_id,roll_no,student_email,guardian_name,guardian_email,guardian_phone\nSVPS-2026-099,Neha,Gupta,2011-03-14,female,${sections[0]?.id || "SECTION_UUID"},11,neha99@svps.edu.in,Alok Gupta,alok@example.com,+919800011223`}
              className="font-mono-num text-xs"
            />
            <Button onClick={handleBulkImport} disabled={importing} className="w-full">
              {importing ? "Importing Students..." : "Validate & Import Batch"}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
