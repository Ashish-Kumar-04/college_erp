import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/security/auth-guard";
import { AppShell, type NavItem } from "@/components/layout/app-shell";

const STUDENT_NAV: NavItem[] = [
  { label: "Home", href: "/student", icon: "dashboard" },
  { label: "Schedule", href: "/student/schedule", icon: "timetable" },
  { label: "Work", href: "/student/homework", icon: "homework" },
  { label: "Marks", href: "/student/academics", icon: "marks" },
  { label: "Hub", href: "/student/hub", icon: "profile" },
];

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  let ctx;
  try {
    ctx = await requireAuth(["student"]);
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
      panelTitle="Student Space"
      schoolName={school?.name || "SchoolOS"}
      userName={profile?.full_name || auth.email}
      userRole="student"
      navItems={STUDENT_NAV}
    >
      {children}
    </AppShell>
  );
}
