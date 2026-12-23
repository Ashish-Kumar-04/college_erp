"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, FileDown, ShieldCheck } from "lucide-react";
import { formatCurrencyPaise, formatShortDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface InvoiceRow {
  id: string;
  invoice_no: string;
  title: string;
  due_date: string;
  total_paise: number;
  paid_paise: number;
  status: string;
}

interface ReceiptRow {
  id: string;
  invoice_id: string;
  receipt_no: string;
  issued_at: string;
  amount_paise: number;
  provider: string;
}

export function ParentFeesClient({
  childName,
  invoices,
  receipts,
}: {
  childName: string;
  invoices: InvoiceRow[];
  receipts: ReceiptRow[];
}) {
  const router = useRouter();
  const [payingId, setPayingId] = useState<string | null>(null);

  async function handlePayTestMode(inv: InvoiceRow) {
    setPayingId(inv.id);
    try {
      const idempotencyKey = `pay_${inv.id}_${Date.now()}`;
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoice_id: inv.id, idempotency_key: idempotencyKey }),
      });
      const orderData = (await orderRes.json()) as {
        orderId?: string;
        amountPaise?: number;
        error?: string;
      };
      if (!orderRes.ok || !orderData.orderId) {
        throw new Error(orderData.error || "Could not create order");
      }

      const simRes = await fetch("/api/payments/simulate-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: orderData.orderId }),
      });
      const simData = (await simRes.json()) as { receiptNo?: string; error?: string };
      if (!simRes.ok) {
        throw new Error(simData.error || "Test checkout failed");
      }

      toast.success(`Payment captured! Receipt ${simData.receiptNo} issued.`);
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment failed");
    } finally {
      setPayingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>Fee Invoices — {childName}</CardTitle>
            <CardDescription>
              Server-verified amounts • Idempotent test-mode checkout with HMAC-signed webhooks
            </CardDescription>
          </div>
          <Badge variant="default" className="gap-1">
            <ShieldCheck className="h-3 w-3" /> Test Mode Active (₹0 Fee)
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3">
          {invoices.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-6 text-center">No invoices for {childName}.</p>
          ) : (
            invoices.map((inv) => {
              const balance = Math.max(0, Number(inv.total_paise) - Number(inv.paid_paise));
              const rec = receipts.find((r) => r.invoice_id === inv.id);
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-xs text-[var(--accent-primary)]">
                        {inv.invoice_no}
                      </span>
                      <Badge
                        variant={
                          inv.status === "paid"
                            ? "success"
                            : inv.status === "overdue"
                              ? "danger"
                              : "warning"
                        }
                      >
                        {inv.status}
                      </Badge>
                    </div>
                    <p className="font-semibold text-sm mt-1">{inv.title}</p>
                    <p className="text-xs text-[var(--text-muted)] font-mono-num">
                      Due {formatShortDate(inv.due_date)} • Total {formatCurrencyPaise(inv.total_paise)} • Paid{" "}
                      {formatCurrencyPaise(inv.paid_paise)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {balance > 0 && inv.status !== "void" && (
                      <Button
                        size="sm"
                        disabled={payingId === inv.id}
                        onClick={() => handlePayTestMode(inv)}
                      >
                        <CreditCard className="h-4 w-4" />
                        {payingId === inv.id
                          ? "Processing..."
                          : `Pay ${formatCurrencyPaise(balance)}`}
                      </Button>
                    )}
                    {rec && (
                      <a
                        href={`/api/pdf/receipt/${rec.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium hover:border-[var(--accent-primary)]"
                      >
                        <FileDown className="h-3.5 w-3.5" /> Receipt PDF
                      </a>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
