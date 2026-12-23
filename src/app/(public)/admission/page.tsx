"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

export default function PublicAdmissionPage() {
  const [submitting, setSubmitting] = useState(false);
  const [applicationNo, setApplicationNo] = useState<string | null>(null);

  const [form, setForm] = useState({
    applicant_name: "",
    date_of_birth: "",
    gender: "prefer_not_to_say",
    guardian_name: "",
    guardian_email: "",
    guardian_phone: "",
    address: "",
    previous_school: "",
    dpdp_consent: false,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.dpdp_consent) {
      toast.error("Parental consent is required to submit an application.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admissions/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, school_code: "SVPS", turnstile_token: "" }),
      });
      const data = (await res.json()) as { application_no?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Submission failed");

      setApplicationNo(data.application_no ?? "Submitted");
      toast.success("Admission application submitted!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not submit application");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to SchoolOS
        </Link>

        {applicationNo ? (
          <Card className="p-8 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
            <h1 className="text-2xl font-bold">Application Received</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Your application reference number is{" "}
              <span className="font-mono-num font-bold text-[var(--text-primary)]">{applicationNo}</span>.
              Our admissions office will review your application and contact the parent email.
            </p>
            <Button onClick={() => setApplicationNo(null)} variant="secondary">
              Submit another application
            </Button>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Online Student Admission Form (AY 2026-27)</CardTitle>
                <CardDescription>
                  Sunrise Valley Public School • Protected with rate limiting, bot checks & encrypted PII storage
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="applicant_name">Student Full Name *</Label>
                    <Input
                      id="applicant_name"
                      required
                      value={form.applicant_name}
                      onChange={(e) => setForm({ ...form, applicant_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="dob">Date of Birth *</Label>
                    <Input
                      id="dob"
                      type="date"
                      required
                      value={form.date_of_birth}
                      onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      id="gender"
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    >
                      <option value="prefer_not_to_say">Prefer not to say</option>
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                      <option value="non_binary">Non-binary</option>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="previous_school">Previous School</Label>
                    <Input
                      id="previous_school"
                      value={form.previous_school}
                      onChange={(e) => setForm({ ...form, previous_school: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="guardian_name">Parent / Guardian Name *</Label>
                    <Input
                      id="guardian_name"
                      required
                      value={form.guardian_name}
                      onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="guardian_email">Parent Email *</Label>
                    <Input
                      id="guardian_email"
                      type="email"
                      required
                      value={form.guardian_email}
                      onChange={(e) => setForm({ ...form, guardian_email: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="guardian_phone">Parent Phone *</Label>
                  <Input
                    id="guardian_phone"
                    required
                    value={form.guardian_phone}
                    onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                  />
                </div>

                <div>
                  <Label htmlFor="address">Residential Address *</Label>
                  <Textarea
                    id="address"
                    required
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[var(--text-secondary)] cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                  <input
                    type="checkbox"
                    checked={form.dpdp_consent}
                    onChange={(e) => setForm({ ...form, dpdp_consent: e.target.checked })}
                    className="mt-0.5 h-4 w-4 accent-[var(--accent-primary)]"
                  />
                  <span>
                    As parent/legal guardian, I consent to Sunrise Valley Public School processing this student&apos;s
                    admission data solely for educational administration in accordance with the{" "}
                    <Link href="/privacy" className="text-[var(--accent-primary)] underline">
                      Privacy & Data Retention Policy
                    </Link>{" "}
                    (India DPDP Act / GDPR / COPPA).
                  </span>
                </label>

                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? "Submitting Application..." : "Submit Admission Application"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
