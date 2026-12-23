import { requireAuth } from "@/lib/security/auth-guard";
import { MessagesClient } from "./messages-client";

export default async function TeacherMessagesPage() {
  const { supabase, auth } = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);

  const [{ data: threads }, { data: messages }, { data: students }] = await Promise.all([
    supabase
      .from("threads")
      .select("id, thread_type, subject, moderation_status, is_locked, created_at")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("messages")
      .select("id, thread_id, sender_profile_id, body, reported_at, created_at, profiles!messages_sender_profile_id_fkey(full_name, role)")
      .eq("school_id", auth.schoolId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(100),
    supabase
      .from("students")
      .select("id, profile_id, first_name, last_name")
      .eq("school_id", auth.schoolId)
      .not("profile_id", "is", null)
      .is("deleted_at", null)
      .limit(30),
  ]);

  return (
    <MessagesClient
      currentProfileId={auth.profileId}
      threads={threads ?? []}
      messages={(messages ?? []).map((m) => {
        const sender = m.profiles as { full_name?: string; role?: string } | null;
        return {
          id: m.id,
          thread_id: m.thread_id,
          sender_profile_id: m.sender_profile_id,
          senderName: sender?.full_name ?? "User",
          senderRole: sender?.role ?? "",
          body: m.body,
          reported_at: m.reported_at,
          created_at: m.created_at,
        };
      })}
      recipients={(students ?? [])
        .filter((s): s is typeof s & { profile_id: string } => Boolean(s.profile_id))
        .map((s) => ({
          id: s.profile_id,
          student_id: s.id,
          label: `${s.first_name} ${s.last_name} (Student)`,
        }))}
    />
  );
}
