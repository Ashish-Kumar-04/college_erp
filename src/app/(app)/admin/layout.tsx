import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/security/auth-guard";
import { AppShell, type NavItem } from "@/components/layout/app-shell";

const ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/admin", icon: "dashboard" },
  { label: "Academics", href: "/admin/academics", icon: "academics" },
  { label: "Students", href: "/admin/students", icon: "students" },
  { label: "Admissions", href: "/admin/admissions", icon: "admissions" },
  { label: "Staff & Leaves", href: "/admin/staff", icon: "staff" },
  { label: "Timetable", href: "/admin/timetable", icon: "timetable" },
  { label: "Fees", href: "/admin/fees", icon: "fees" },
  { label: "Operations", href: "/admin/operations", icon: "library" },
  { label: "Wellbeing", href: "/admin/wellbeing", icon: "wellbeing" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  let ctx;
  try {
    ctx = await requireAuth([
      "super_admin",
      "admin",
      "accountant",
      "librarian",
      "transport_manager",
      "counsellor",
    ]);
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
      panelTitle="Admin Command Center"
      schoolName={school?.name || "SchoolOS"}
      userName={profile?.full_name || auth.email}
      userRole={auth.role}
      navItems={ADMIN_NAV}
    >
      {children}
    </AppShell>
  );
}
