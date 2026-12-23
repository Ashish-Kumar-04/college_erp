import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const expected = process.env.CRON_SECRET;

  // Allow unauthenticated local/uptime ping without leaking internals, or verified cron ping
  const isCron = Boolean(expected && authHeader === `Bearer ${expected}`);
  try {
    const admin = createAdminClient();
    const { count, error } = await admin
      .from("schools")
      .select("id", { count: "exact", head: true });

    if (error) {
      return NextResponse.json({ status: "degraded" }, { status: 503 });
    }

    return NextResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      ...(isCron ? { schools: count ?? 0 } : {}),
    });
  } catch {
    return NextResponse.json({ status: "error" }, { status: 500 });
  }
}
