"use client";

import React, { useState } from "react";
import { BellRing, Banknote, FileDown, Plus } from "lucide-react";
import {
  createInvoiceBatchAction,
  recordOfflinePaymentAction,
  sendFeeReminderAction,
} from "../actions";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input, Label, Select } from "@/components/ui/input";
import { toast } from "sonner";

interface Props {
  feeStructures: Array<{
    id: string;
    name: string;
    frequency: string;
    className: string;
    items: Array<{ name: string; amount_paise: number }>;
  }>;
  invoices: Array<{
    id: string;
    invoice_no: string;
    title: string;
    due_date: string;
    total_paise: number;
    paid_paise: number;
    status: string;
    student_id: string;
    studentName: string;
    admissionNo: string;
  }>;
  receipts: Array<{ id: string; invoice_id: string; receipt_no: string }>;
  sections: Array<{ id: string; label: string }>;
}

export function AdminFeesClient({ feeStructures, invoices, receipts, sections }: Props) {
  const [busy, setBusy] = useState(false);
  const [batchForm, setBatchForm] = useState({
    section_id: sections[0]?.id || "",
    title: "Term 3 Tuition Fee",
    due_date: new Date(Date.now() + 14 * 86400_000).toISOString().slice(0, 10),
    amount_inr: "18500",
    concession_inr: "0",
  });

  const defaulters = invoices.filter((i) => i.status === "pending" || i.status === "partial" || i.status === "overdue");

  async function handleGenerateBatch(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await createInvoiceBatchAction({
      section_id: batchForm.section_id,
      title: batchForm.title,
      due_date: batchForm.due_date,
      subtotal_paise: Math.round(Number(batchForm.amount_inr) * 100),
      concession_paise: Math.round(Number(batchForm.concession_inr) * 100),
    });
    setBusy(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Fee Structures</CardTitle>
              <CardDescription>Configured tuition & term schedules</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {feeStructures.map((fs) => (
              <div
                key={fs.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{fs.name}</span>
                  <Badge variant="default">{fs.frequency}</Badge>
                </div>
                <p className="text-[var(--text-muted)]">{fs.className}</p>
                {fs.items.map((it, idx) => (
                  <p key={idx} className="font-mono-num text-[var(--text-secondary)]">
                    • {it.name}: {formatCurrencyPaise(it.amount_paise)}
                  </p>
                ))}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Generate Section Invoices</CardTitle>
              <CardDescription>Creates itemized invoices for all active students in a section</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleGenerateBatch} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <Label>Section</Label>
                  <Select
                    value={batchForm.section_id}
                    onChange={(e) => setBatchForm({ ...batchForm, section_id: e.target.value })}
                  >
                    {sections.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label>Due Date</Label>
                  <Input
                    type="date"
                    value={batchForm.due_date}
                    onChange={(e) => setBatchForm({ ...batchForm, due_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <Label>Title</Label>
                  <Input
                    required
                    value={batchForm.title}
                    onChange={(e) => setBatchForm({ ...batchForm, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Amount (INR)</Label>
                  <Input
                    type="number"
                    min={1}
                    required
                    value={batchForm.amount_inr}
                    onChange={(e) => setBatchForm({ ...batchForm, amount_inr: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Concession (INR)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={batchForm.concession_inr}
                    onChange={(e) => setBatchForm({ ...batchForm, concession_inr: e.target.value })}
                  />
                </div>
              </div>
              <Button type="submit" disabled={busy} className="w-full">
                <Plus className="h-4 w-4" /> Generate Invoices
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Defaulters & Ledger */}
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>Invoices & Defaulters ({defaulters.length} unpaid)</CardTitle>
            <CardDescription>Record offline payments (cash/cheque/UPI) or send parent reminders</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {invoices.map((inv) => {
            const balance = Math.max(0, inv.total_paise - inv.paid_paise);
            const rec = receipts.find((r) => r.invoice_id === inv.id);
            return (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-[var(--accent-primary)]">{inv.invoice_no}</span>
                    <Badge variant={inv.status === "paid" ? "success" : "warning"}>{inv.status}</Badge>
                  </div>
                  <p className="font-semibold text-sm mt-0.5">
                    {inv.studentName} ({inv.admissionNo}) — {inv.title}
                  </p>
                  <p className="text-[var(--text-muted)] font-mono-num">
                    Due {formatShortDate(inv.due_date)} • Total {formatCurrencyPaise(inv.total_paise)} • Paid{" "}
                    {formatCurrencyPaise(inv.paid_paise)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {balance > 0 && (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const res = await recordOfflinePaymentAction({
                            invoice_id: inv.id,
                            amount_paise: balance,
                            provider: "offline_cash",
                          });
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.message);
                        }}
                      >
                        <Banknote className="h-3.5 w-3.5" /> Record Cash
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          const res = await sendFeeReminderAction(inv.id);
                          if (res.ok) toast.success(res.message);
                          else toast.error(res.message);
                        }}
                      >
                        <BellRing className="h-3.5 w-3.5" /> Remind
                      </Button>
                    </>
                  )}
                  {rec && (
                    <a
                      href={`/api/pdf/receipt/${rec.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 hover:border-[var(--accent-primary)]"
                    >
                      <FileDown className="h-3.5 w-3.5" /> {rec.receipt_no}
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
