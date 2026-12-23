"use client";

import React, { useState } from "react";
import { Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getHomeForRole } from "@/lib/supabase/middleware";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { toast } from "sonner";

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 10) {
      toast.error("Password must be at least 10 characters long");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;

      const res = await fetch("/api/auth/complete-reset", { method: "POST" });
      if (!res.ok) throw new Error("Failed to clear reset flag");

      await supabase.auth.refreshSession();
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

      toast.success("Password updated! Welcome to SchoolOS.");
      window.location.assign(getHomeForRole(role));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Password update failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] px-4 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-[var(--accent-primary)]" />
              Set Your New Password
            </CardTitle>
            <CardDescription>
              First-login security policy requires replacing your temporary password before continuing.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="new-password">New Password (min 10 characters)</Label>
              <Input
                id="new-password"
                type="password"
                required
                minLength={10}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Strong unique passphrase"
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                required
                minLength={10}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? "Updating..." : "Update Password & Continue"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
