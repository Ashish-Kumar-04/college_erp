import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/lib/supabase/middleware";

export interface AuthContext {
  userId: string;
  email: string;
  profileId: string;
  schoolId: string;
  role: AppRole;
  staffId: string | null;
  studentId: string | null;
  guardianId: string | null;
  aal: "aal1" | "aal2";
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

const STAFF_ROLES = new Set<AppRole>([
  "super_admin",
  "admin",
  "class_teacher",
  "teacher",
  "accountant",
  "librarian",
  "transport_manager",
  "counsellor",
]);

/**
 * Deduplicates Supabase Auth, profile lookup, and MFA AAL lookup across Layout + Page
 * within a single React Server Component render pass.
 */
const resolveBaseAuth = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new AuthError("Authentication required", 401);
  }

  const [{ data: profile, error: profError }, { data: aalData }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, school_id, role, email, is_active, must_reset_password")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .single(),
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
  ]);

  if (profError || !profile || !profile.is_active) {
    throw new AuthError("Active school profile not found", 403);
  }

  const role = profile.role as AppRole;
  const currentAal = (aalData?.currentLevel as "aal1" | "aal2" | undefined) ?? "aal1";
  const nextAal = (aalData?.nextLevel as "aal1" | "aal2" | undefined) ?? "aal1";

  let staffId = (user.app_metadata?.staff_id as string | null) ?? null;
  let studentId = (user.app_metadata?.student_id as string | null) ?? null;
  let guardianId = (user.app_metadata?.guardian_id as string | null) ?? null;

  if (!staffId && STAFF_ROLES.has(role)) {
    const { data: st } = await supabase
      .from("staff")
      .select("id")
      .eq("profile_id", profile.id)
      .is("deleted_at", null)
      .maybeSingle();
    staffId = st?.id ?? null;
  } else if (!studentId && role === "student") {
    const { data: stu } = await supabase
      .from("students")
      .select("id")
      .eq("profile_id", profile.id)
      .is("deleted_at", null)
      .maybeSingle();
    studentId = stu?.id ?? null;
  } else if (!guardianId && role === "parent") {
    const { data: g } = await supabase
      .from("guardians")
      .select("id")
      .eq("profile_id", profile.id)
      .is("deleted_at", null)
      .maybeSingle();
    guardianId = g?.id ?? null;
  }

  return {
    supabase,
    nextAal,
    auth: {
      userId: user.id,
      email: profile.email,
      profileId: profile.id,
      schoolId: profile.school_id,
      role,
      staffId,
      studentId,
      guardianId,
      aal: currentAal,
    } satisfies AuthContext,
  };
});

export async function requireAuth(
  allowedRoles?: AppRole[],
  options?: { requireAal2?: boolean }
): Promise<{
  supabase: Awaited<ReturnType<typeof createClient>>;
  auth: AuthContext;
}> {
  const { supabase, auth, nextAal } = await resolveBaseAuth();

  if (allowedRoles && !allowedRoles.includes(auth.role)) {
    throw new AuthError("Insufficient permissions for this action", 403);
  }

  if (options?.requireAal2 && nextAal === "aal2" && auth.aal !== "aal2") {
    throw new AuthError("MFA verification required", 403);
  }

  return { supabase, auth };
}
