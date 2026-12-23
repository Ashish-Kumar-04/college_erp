import { redirect } from "next/navigation";
import { requireAuth } from "@/lib/security/auth-guard";
import { AppShell, type NavItem } from "@/components/layout/app-shell";

const PARENT_NAV: NavItem[] = [
  { label: "Child", href: "/parent", icon: "dashboard" },
  { label: "Fees", href: "/parent/fees", icon: "fees" },
  { label: "Connect", href: "/parent/connect", icon: "messages" },
];

export default async function ParentLayout({ children }: { children: React.ReactNode }) {
  let ctx;
  try {
    ctx = await requireAuth(["parent"]);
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
      panelTitle="Parent Portal"
      schoolName={school?.name || "SchoolOS"}
      userName={profile?.full_name || auth.email}
      userRole="parent"
      navItems={PARENT_NAV}
    >
      {children}
    </AppShell>
  );
}
