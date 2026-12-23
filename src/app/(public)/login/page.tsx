"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, Mail, Sparkles, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getHomeForRole } from "@/lib/supabase/middleware";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@svps.edu.in" },
  { label: "Teacher", email: "teacher1@svps.edu.in" },
  { label: "Student", email: "student1@svps.edu.in" },
  { label: "Parent", email: "parent1@svps.edu.in" },
];

function LoginForm() {
  const searchParams = useSearchParams();
  const nextParam = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [magicMode, setMagicMode] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();

      if (magicMode) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: `${window.location.origin}/login` },
        });
        if (error) throw error;
        toast.success("Magic sign-in link sent! Check your inbox.");
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      const { data: profile, error: profErr } = await supabase
        .from("profiles")
        .select("role, must_reset_password")
        .eq("user_id", data.user.id)
        .is("deleted_at", null)
        .single();

      if (profErr || !profile) {
        throw new Error("Active school profile not found for this account");
      }

      const role = profile.role;
      const mustReset = Boolean(profile.must_reset_password);
      const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (mustReset) {
        window.location.assign("/reset-password");
      } else if (aalData?.nextLevel === "aal2" && aalData.currentLevel !== "aal2") {
        window.location.assign(`/mfa${nextParam ? `?next=${encodeURIComponent(nextParam)}` : ""}`);
      } else {
        const target = nextParam && nextParam.startsWith("/") ? nextParam : getHomeForRole(role);
        window.location.assign(target);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-36 left-1/2 -translate-x-1/2 h-80 w-[560px] rounded-full bg-[var(--accent-glow)] blur-3xl opacity-50"
      />
      <div className="relative z-10 w-full max-w-md space-y-5">
        <div className="text-center space-y-1.5">
          <Link href="/" className="inline-flex items-center gap-2.5 font-bold text-xl">
            <span className="h-10 w-10 rounded-xl bg-[var(--accent-primary)] flex items-center justify-center text-white shadow-[0_0_20px_var(--accent-glow)]">
              S
            </span>
            SchoolOS
          </Link>
          <p className="text-xs text-[var(--text-secondary)]">
            Sunrise Valley Public School • Secure Campus Portal
          </p>
        </div>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{magicMode ? "Magic Link Sign-In" : "Welcome back"}</CardTitle>
              <CardDescription>
                {magicMode
                  ? "We will send a one-time login link to your school email"
                  : "Sign in with your verified school account"}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email Address</Label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@svps.edu.in"
                    className="pl-10"
                  />
                </div>
              </div>

              {!magicMode && (
                <div>
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3.5" />
                    <Input
                      id="password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="pl-10"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Signing in..." : magicMode ? "Send Magic Link" : "Sign In"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setMagicMode(!magicMode)}
                className="text-[var(--accent-primary)] hover:underline"
              >
                {magicMode ? "Use password instead" : "Use passwordless magic link"}
              </button>
              <Link href="/admission" className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
                New admission?
              </Link>
            </div>
          </CardContent>
        </Card>

        {process.env.NODE_ENV !== "production" && (
          <Card className="p-4">
            <p className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 mb-2.5">
              <Sparkles className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Local Demo Quick-Fill (Password: <code className="font-mono-num">DemoPass#2026</code>)
            </p>
            <div className="grid grid-cols-4 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setMagicMode(false);
                    setEmail(acc.email);
                    setPassword("DemoPass#2026");
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-2.5 text-xs font-medium hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)] transition-all cursor-pointer active:scale-95"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--bg-canvas)]" />}>
      <LoginForm />
    </Suspense>
  );
}
