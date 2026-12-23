import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireAuth, AuthError } from "@/lib/security/auth-guard";
import { createAdminClient } from "@/lib/supabase/admin";

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  // Prevent CSV formula injection (=, +, -, @)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  try {
    const { supabase, auth } = await requireAuth(["super_admin", "admin", "accountant"], {
      requireAal2: true,
    });

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "students";

    let headers: string[] = [];
    let rows: unknown[][] = [];

    if (type === "students") {
      const { data } = await supabase
        .from("students_directory_v")
        .select("admission_no, first_name, last_name, roll_no, status")
        .eq("school_id", auth.schoolId)
        .order("admission_no");
      headers = ["admission_no", "first_name", "last_name", "roll_no", "status"];
      rows = (data ?? []).map((r) => [r.admission_no, r.first_name, r.last_name, r.roll_no, r.status]);
    } else if (type === "fees") {
      const { data } = await supabase
        .from("invoices")
        .select("invoice_no, title, due_date, total_paise, paid_paise, status")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null);
      headers = ["invoice_no", "title", "due_date", "total_inr", "paid_inr", "status"];
      rows = (data ?? []).map((r) => [
        r.invoice_no,
        r.title,
        r.due_date,
        Number(r.total_paise) / 100,
        Number(r.paid_paise) / 100,
        r.status,
      ]);
    } else if (type === "attendance") {
      const { data } = await supabase
        .from("attendance")
        .select("attendance_date, student_id, status, synced_from_offline")
        .eq("school_id", auth.schoolId)
        .is("deleted_at", null)
        .limit(1000);
      headers = ["attendance_date", "student_id", "status", "synced_from_offline"];
      rows = (data ?? []).map((r) => [r.attendance_date, r.student_id, r.status, r.synced_from_offline]);
    } else if (type === "audit") {
      const { data } = await supabase
        .from("audit_logs")
        .select("created_at, action, table_name, actor_role, entry_hash")
        .eq("school_id", auth.schoolId)
        .order("created_at", { ascending: false })
        .limit(500);
      headers = ["created_at", "action", "table_name", "actor_role", "entry_hash"];
      rows = (data ?? []).map((r) => [r.created_at, r.action, r.table_name, r.actor_role, r.entry_hash]);
    } else {
      return NextResponse.json({ error: "Unsupported export type" }, { status: 400 });
    }

    // Record EXPORT in immutable audit trail
    const admin = createAdminClient();
    const { data: prev } = await admin
      .from("audit_logs")
      .select("entry_hash")
      .eq("school_id", auth.schoolId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const prevHash = prev?.entry_hash ?? "GENESIS";
    const entryHash = crypto
      .createHash("sha256")
      .update(`${prevHash}|${auth.schoolId}|EXPORT|${type}|${Date.now()}`)
      .digest("hex");

    await admin.from("audit_logs").insert({
      school_id: auth.schoolId,
      actor_profile_id: auth.profileId,
      actor_role: auth.role,
      action: "EXPORT",
      table_name: type,
      prev_hash: prevHash,
      entry_hash: entryHash,
      created_by: auth.userId,
    });

    const csv = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="schoolos_${type}_${new Date().toISOString().slice(0, 10)}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Export failed" }, { status: 500 });
  }
}
