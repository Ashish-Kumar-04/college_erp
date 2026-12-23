import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendTransactionalEmail } from "@/lib/email/provider";
import { sendWebPushToProfile } from "@/lib/push/vapid";

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString().slice(0, 10);

  const { data: links } = await admin
    .from("student_guardians")
    .select("school_id, student_id, students(first_name, last_name), guardians(full_name, email, profile_id)")
    .eq("receive_alerts", true)
    .is("deleted_at", null);

  let digestsProcessed = 0;

  for (const link of links ?? []) {
    const stu = link.students as { first_name?: string; last_name?: string } | null;
    const g = link.guardians as { full_name?: string; email?: string; profile_id?: string | null } | null;
    if (!g?.email || !stu) continue;

    const [{ data: att }, { data: unpaid }] = await Promise.all([
      admin
        .from("attendance")
        .select("status")
        .eq("student_id", link.student_id)
        .gte("attendance_date", weekAgo)
        .is("period_id", null)
        .is("deleted_at", null),
      admin
        .from("invoices")
        .select("total_paise, paid_paise")
        .eq("student_id", link.student_id)
        .in("status", ["pending", "partial", "overdue"])
        .is("deleted_at", null),
    ]);

    const presentDays = (att ?? []).filter((a) => a.status === "present" || a.status === "late").length;
    const totalDays = (att ?? []).length;
    const duePaise = (unpaid ?? []).reduce((acc, i) => acc + Math.max(0, Number(i.total_paise) - Number(i.paid_paise)), 0);

    const summaryText = `${stu.first_name}: ${presentDays}/${totalDays} days present this week. Pending fees: ₹${Math.round(duePaise / 100)}.`;

    if (g.profile_id) {
      await admin.from("notifications").insert({
        school_id: link.school_id,
        recipient_profile_id: g.profile_id,
        title: `Weekly Digest — ${stu.first_name}`,
        body: summaryText,
        channel: "in_app",
        category: "digest",
        action_url: "/parent",
      });
      await sendWebPushToProfile(g.profile_id, {
        title: `Weekly Digest: ${stu.first_name}`,
        body: summaryText,
        url: "/parent",
      });
    }

    await sendTransactionalEmail({
      to: g.email,
      subject: `SchoolOS Weekly Summary for ${stu.first_name}`,
      html: `<p>Hi ${g.full_name},</p><p>${summaryText}</p>`,
    });

    digestsProcessed += 1;
  }

  return NextResponse.json({ ok: true, digestsProcessed });
}
