import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/security/auth-guard";
import { AppShell, type NavItem } from "@/components/layout/app-shell";

const TEACHER_NAV: NavItem[] = [
  { label: "Today", href: "/teacher", icon: "dashboard" },
  { label: "Attendance", href: "/teacher/attendance", icon: "attendance" },
  { label: "Homework", href: "/teacher/homework", icon: "homework" },
  { label: "Marks", href: "/teacher/marks", icon: "marks" },
  { label: "Classroom", href: "/teacher/classroom", icon: "classroom" },
  { label: "Messages", href: "/teacher/messages", icon: "messages" },
];

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  let ctx;
  try {
    ctx = await requireAuth(["teacher", "class_teacher", "admin", "super_admin"]);
  } catch {
    redirect("/login");
  }

  const { supabase, auth } = ctx;
  const [{ data: profile }, { data: school }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", auth.profileId).single(),
    supabase.from("schools").select("name").eq("id", auth.schoolId).single(),
  ]);

  return (
    <AppShell
      panelTitle="Teacher Workspace"
      schoolName={school?.name || "SchoolOS"}
      userName={profile?.full_name || auth.email}
      userRole={auth.role}
      navItems={TEACHER_NAV}
    >
      {children}
    </AppShell>
  );
}
