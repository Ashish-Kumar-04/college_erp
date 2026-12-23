import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";

export async function GET() {
  try {
    const { supabase, auth } = await requireAuth();
    const { data, error } = await supabase
      .from("notifications")
      .select("id, title, body, category, action_url, read_at, created_at")
      .eq("recipient_profile_id", auth.profileId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ notifications: data ?? [] });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { supabase, auth } = await requireAuth();
    const { id } = (await request.json()) as { id?: string };

    let q = supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("recipient_profile_id", auth.profileId)
      .is("read_at", null);

    if (id) q = q.eq("id", id);

    const { error } = await q;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
