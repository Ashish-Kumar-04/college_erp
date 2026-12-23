import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export type AppRole =
  | "super_admin"
  | "admin"
  | "class_teacher"
  | "teacher"
  | "accountant"
  | "librarian"
  | "transport_manager"
  | "counsellor"
  | "student"
  | "parent";

const ROLE_HOME: Record<AppRole, string> = {
  super_admin: "/admin",
  admin: "/admin",
  accountant: "/admin",
  librarian: "/admin",
  transport_manager: "/admin",
  counsellor: "/admin",
  class_teacher: "/teacher",
  teacher: "/teacher",
  student: "/student",
  parent: "/parent",
};

const ADMIN_PANEL_ROLES = new Set<AppRole>([
  "super_admin",
  "admin",
  "accountant",
  "librarian",
  "transport_manager",
  "counsellor",
]);

const TEACHER_PANEL_ROLES = new Set<AppRole>(["teacher", "class_teacher", "admin", "super_admin"]);

export function getHomeForRole(role?: string | null): string {
  if (!role || !(role in ROLE_HOME)) return "/login";
  return ROLE_HOME[role as AppRole];
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const pathname = request.nextUrl.pathname;
  const isProtectedPanel =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/teacher") ||
    pathname.startsWith("/student") ||
    pathname.startsWith("/parent");
  const isAuthPage =
    pathname === "/login" || pathname.startsWith("/mfa") || pathname.startsWith("/reset-password");

  // API routes handle fine-grained auth in requireAuth(); skip duplicate middleware lookups for fast responses.
  if (pathname.startsWith("/api/")) {
    return supabaseResponse;
  }

  // Only inspect session/profile/MFA on protected panels or auth routes.
  if (!isProtectedPanel && !isAuthPage) {
    return supabaseResponse;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && (isProtectedPanel || pathname.startsWith("/mfa") || pathname.startsWith("/reset-password"))) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user) {
    const [{ data: profile }, { data: aalData }] = await Promise.all([
      supabase
        .from("profiles")
        .select("role, must_reset_password")
        .eq("user_id", user.id)
        .is("deleted_at", null)
        .maybeSingle(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

    const appRole = (profile?.role as AppRole | undefined) ?? null;
    const mustReset = Boolean(profile?.must_reset_password);
    const needsMfa = Boolean(aalData && aalData.nextLevel === "aal2" && aalData.currentLevel !== "aal2");

    if (mustReset && pathname !== "/reset-password") {
      const resetUrl = request.nextUrl.clone();
      resetUrl.pathname = "/reset-password";
      return NextResponse.redirect(resetUrl);
    }

    if (pathname === "/login" && appRole && !mustReset) {
      if (needsMfa) {
        return NextResponse.redirect(new URL("/mfa", request.url));
      }
      return NextResponse.redirect(new URL(getHomeForRole(appRole), request.url));
    }

    if (isProtectedPanel && appRole) {
      if (needsMfa) {
        const mfaUrl = request.nextUrl.clone();
        mfaUrl.pathname = "/mfa";
        mfaUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(mfaUrl);
      }

      if (pathname.startsWith("/admin") && !ADMIN_PANEL_ROLES.has(appRole)) {
        return NextResponse.redirect(new URL(getHomeForRole(appRole), request.url));
      }
      if (pathname.startsWith("/teacher") && !TEACHER_PANEL_ROLES.has(appRole)) {
        return NextResponse.redirect(new URL(getHomeForRole(appRole), request.url));
      }
      if (pathname.startsWith("/student") && appRole !== "student") {
        return NextResponse.redirect(new URL(getHomeForRole(appRole), request.url));
      }
      if (pathname.startsWith("/parent") && appRole !== "parent") {
        return NextResponse.redirect(new URL(getHomeForRole(appRole), request.url));
      }
    }
  }

  return supabaseResponse;
}
