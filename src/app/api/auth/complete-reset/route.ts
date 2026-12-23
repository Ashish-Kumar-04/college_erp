import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST() {
  try {
    const { auth } = await requireAuth();
    const admin = createAdminClient();

    const { error } = await admin
      .from("profiles")
      .update({ must_reset_password: false })
      .eq("id", auth.profileId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}
