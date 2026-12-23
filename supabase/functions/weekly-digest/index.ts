// Supabase Edge Function: Scheduled Weekly Parent Digest & Fee Reminder
// Deploy with: supabase functions deploy weekly-digest
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const secret = Deno.env.get("CRON_SECRET");
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: links } = await supabase
    .from("student_guardians")
    .select("school_id, student_id, guardians(profile_id)")
    .eq("receive_alerts", true)
    .is("deleted_at", null);

  let sent = 0;
  for (const link of links ?? []) {
    const profileId = (link.guardians as { profile_id?: string | null } | null)?.profile_id;
    if (!profileId) continue;

    await supabase.from("notifications").insert({
      school_id: link.school_id,
      recipient_profile_id: profileId,
      title: "Weekly Campus Digest",
      body: "Your child's weekly attendance, homework, and fee summary is ready in the Parent Portal.",
      channel: "in_app",
      category: "digest",
      action_url: "/parent",
    });
    sent += 1;
  }

  return new Response(JSON.stringify({ ok: true, sent }), {
    headers: { "Content-Type": "application/json" },
  });
});
