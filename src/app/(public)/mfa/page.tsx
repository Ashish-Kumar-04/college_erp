"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, KeyRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getHomeForRole } from "@/lib/supabase/middleware";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

function MfaContent() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");

  const [factorId, setFactorId] = useState<string | null>(null);
  const [qrSvg, setQrSvg] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    async function loadMfa() {
      const supabase = createClient();
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp?.find((f) => f.status === "verified");
      if (verified) {
        setFactorId(verified.id);
        setLoading(false);
        return;
      }

      const { data: enrolled, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "SchoolOS Authenticator",
      });
      if (error) {
        toast.error(error.message);
      } else if (enrolled) {
        setFactorId(enrolled.id);
        setQrSvg(enrolled.totp.qr_code);
        setSecret(enrolled.totp.secret);
      }
      setLoading(false);
    }
    loadMfa();
  }, []);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setVerifying(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: code.trim(),
      });
      if (error) throw error;

      const { data: userRes } = await supabase.auth.getUser();
      let role: string | null = null;
      if (userRes.user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("role")
          .eq("user_id", userRes.user.id)
          .maybeSingle();
        role = prof?.role ?? null;
      }
      toast.success("MFA verified (AAL2 session active)");
      window.location.assign(nextPath || getHomeForRole(role));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Invalid TOTP code");
    } finally {
      setVerifying(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[var(--accent-primary)]" />
              Two-Factor Authentication (TOTP)
            </CardTitle>
            <CardDescription>
              {qrSvg
                ? "Scan this QR code in Google Authenticator, Authy, or 1Password, then enter the 6-digit code."
                : "Enter the 6-digit verification code from your authenticator app."}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-[var(--text-secondary)]">Preparing MFA challenge...</p>
          ) : (
            <form onSubmit={handleVerify} className="space-y-4">
              {qrSvg && (
                <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-4">
                  {/* Supabase returns a safe data:image/svg+xml URI */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={qrSvg} alt="TOTP MFA QR Code" className="h-44 w-44" />
                  {secret && (
                    <p className="text-[11px] font-mono text-zinc-700 break-all text-center">
                      Setup key: {secret}
                    </p>
                  )}
                </div>
              )}

              <div>
                <Label htmlFor="totp-code">6-Digit Code</Label>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
                  <Input
                    id="totp-code"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    className="pl-10 font-mono-num tracking-widest"
                  />
                </div>
              </div>

              <Button type="submit" disabled={verifying || code.length !== 6} className="w-full">
                {verifying ? "Verifying..." : "Verify & Continue"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function MfaPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <MfaContent />
    </Suspense>
  );
}
