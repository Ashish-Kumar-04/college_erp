"use client";

import React, { useState } from "react";
import { Check, X } from "lucide-react";
import { reviewAdmissionAction } from "../actions";
import { formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { toast } from "sonner";

interface AdmissionItem {
  id: string;
  application_no: string;
  applicant_name: string;
  date_of_birth: string;
  gender: string;
  guardian_name: string;
  guardian_email: string;
  previous_school: string | null;
  status: string;
  created_at: string;
}

export function AdmissionsClient({
  admissions,
  sections,
}: {
  admissions: AdmissionItem[];
  sections: Array<{ id: string; label: string }>;
}) {
  const [sectionByAdm, setSectionByAdm] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleReview(admissionId: string, decision: "approve" | "reject") {
    setBusyId(admissionId);
    const res = await reviewAdmissionAction({
      admission_id: admissionId,
      decision,
      section_id: sectionByAdm[admissionId] || sections[0]?.id,
    });
    setBusyId(null);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <Card>
      <CardHeader>
        <div>
          <CardTitle>Admission Applications ({admissions.length})</CardTitle>
          <CardDescription>
            Approving provisions student & guardian records, DPDP consent, and forced first-login password reset
          </CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        {admissions.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-8 text-center">
            No online admission applications yet. Applicants can submit via /admission.
          </p>
        ) : (
          <div className="space-y-3">
            {admissions.map((adm) => (
              <div
                key={adm.id}
                className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs text-[var(--accent-primary)]">{adm.application_no}</span>
                    <Badge
                      variant={
                        adm.status === "approved"
                          ? "success"
                          : adm.status === "rejected"
                            ? "danger"
                            : "warning"
                      }
                    >
                      {adm.status}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm">{adm.applicant_name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    DOB: {adm.date_of_birth} • Parent: {adm.guardian_name} ({adm.guardian_email}) • Applied{" "}
                    {formatShortDate(adm.created_at)}
                  </p>
                </div>

                {adm.status === "submitted" || adm.status === "under_review" ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      className="w-40"
                      value={sectionByAdm[adm.id] || sections[0]?.id || ""}
                      onChange={(e) => setSectionByAdm({ ...sectionByAdm, [adm.id]: e.target.value })}
                    >
                      {sections.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </Select>
                    <Button
                      size="sm"
                      disabled={busyId === adm.id}
                      onClick={() => handleReview(adm.id, "approve")}
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={busyId === adm.id}
                      onClick={() => handleReview(adm.id, "reject")}
                    >
                      <X className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
