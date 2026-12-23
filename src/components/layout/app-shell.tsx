"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  LogOut,
  ShieldCheck,
  Sun,
  Moon,
  Languages,
  LayoutDashboard,
  GraduationCap,
  Users,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  CheckSquare,
  FileSpreadsheet,
  NotebookPen,
  MessageSquare,
  HeartHandshake,
  Wallet,
  Library,
  Bus,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { usePreferences, type AccentTheme } from "@/components/providers";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { CommandPalette, type NavActionItem } from "@/components/layout/command-palette";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

export interface NavItem {
  label: string;
  href: string;
  icon:
    | "dashboard"
    | "academics"
    | "students"
    | "admissions"
    | "staff"
    | "timetable"
    | "attendance"
    | "homework"
    | "marks"
    | "classroom"
    | "messages"
    | "fees"
    | "wellbeing"
    | "library"
    | "transport"
    | "profile";
}

const ICONS = {
  dashboard: LayoutDashboard,
  academics: BookOpen,
  students: GraduationCap,
  admissions: ClipboardCheck,
  staff: Users,
  timetable: CalendarClock,
  attendance: CheckSquare,
  homework: NotebookPen,
  marks: FileSpreadsheet,
  classroom: BookOpen,
  messages: MessageSquare,
  fees: Wallet,
  wellbeing: HeartHandshake,
  library: Library,
  transport: Bus,
  profile: Sparkles,
};

const ACCENTS: AccentTheme[] = ["indigo", "emerald", "rose", "amber", "cyan"];

export function AppShell({
  panelTitle,
  schoolName,
  userName,
  userRole,
  navItems,
  children,
}: {
  panelTitle: string;
  schoolName: string;
  userName: string;
  userRole: string;
  navItems: NavItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, setMode, accent, setAccent, locale, setLocale } = usePreferences();
  const dict = getDictionary(locale);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  // Clear optimistic navigation state as soon as Next.js commits the new route
  useEffect(() => {
    setPendingHref(null);
  }, [pathname]);

  const effectivePath = pendingHref ?? pathname;
  const rootHref = navItems[0]?.href ?? "/";
  const activeItem =
    navItems.find((item) => effectivePath === item.href) ||
    navItems.find((item) => item.href !== rootHref && effectivePath.startsWith(item.href)) ||
    navItems[0];

  const paletteActions: NavActionItem[] = navItems.map((i) => ({ label: i.label, href: i.href }));

  async function handleSignOut(globalScope = false) {
    setSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut(globalScope ? { scope: "global" } : undefined);
      toast.success(globalScope ? "Signed out of all devices" : "Signed out");
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[var(--bg-canvas)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--accent-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Instant top progress indicator on route transition */}
      {pendingHref && (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 top-0 z-50 h-0.5 bg-[var(--accent-glow)] overflow-hidden"
        >
          <div className="h-full w-2/3 animate-pulse bg-[var(--accent-primary)] shadow-[0_0_12px_var(--accent-primary)]" />
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
        <div className="flex items-center justify-between px-2 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <Link href={rootHref} className="flex items-center gap-2.5 group">
              <div className="h-9 w-9 rounded-xl bg-[var(--accent-primary)] flex items-center justify-center text-white font-bold text-sm shadow-[0_0_16px_var(--accent-glow)] group-hover:scale-105 transition-transform">
                S
              </div>
              <div>
                <span className="font-bold tracking-tight text-base block leading-none">{dict.appName}</span>
                <span className="text-[11px] text-[var(--text-muted)] truncate block max-w-[165px] mt-1">
                  {schoolName}
                </span>
              </div>
            </Link>
          </div>
        </div>

        <nav className="mt-4 flex-1 space-y-1 overflow-y-auto no-scrollbar pr-1" aria-label="Panel navigation">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const active =
              effectivePath === item.href || (item.href !== rootHref && effectivePath.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={true}
                onClick={() => {
                  if (pathname !== item.href) setPendingHref(item.href);
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all min-h-11 active:scale-[0.99]",
                  active
                    ? "bg-[var(--accent-glow)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/35 shadow-[inset_3px_0_0_var(--accent-primary)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {pendingHref === item.href && (
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-primary)] animate-ping" aria-hidden="true" />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] text-[var(--text-muted)]">Accent</span>
            <div className="flex gap-1.5">
              {ACCENTS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Set ${c} accent`}
                  aria-pressed={accent === c}
                  onClick={() => setAccent(c)}
                  className={cn(
                    "h-4 w-4 rounded-full border transition-transform cursor-pointer",
                    accent === c ? "scale-125 border-white" : "border-transparent opacity-70 hover:opacity-100"
                  )}
                  style={{
                    backgroundColor:
                      c === "indigo"
                        ? "#6366f1"
                        : c === "emerald"
                          ? "#10b981"
                          : c === "rose"
                            ? "#f43f5e"
                            : c === "amber"
                              ? "#f59e0b"
                              : "#06b6d4",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold truncate">{userName}</p>
              <Badge variant="default" className="text-[10px] uppercase shrink-0">
                {userRole.replace("_", " ")}
              </Badge>
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px]">
              <Link
                href="/mfa"
                className="text-[var(--text-secondary)] hover:text-[var(--accent-primary)] inline-flex items-center gap-1"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Security / MFA
              </Link>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => handleSignOut(false)}
                className="text-[var(--text-secondary)] hover:text-red-400 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> {dict.nav.signOut}
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 md:pl-64 flex flex-col pb-24 md:pb-8">
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl px-4 md:px-8 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)] truncate">
              {panelTitle} • {schoolName}
            </p>
            <h1 className="text-lg font-bold tracking-tight truncate">
              {activeItem?.label ?? panelTitle}
            </h1>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex gap-2 text-[var(--text-secondary)] rounded-full px-3.5"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="text-xs">Search</span>
              <kbd className="rounded bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] border border-[var(--border-subtle)]">
                ⌘K
              </kbd>
            </Button>

            <div className="inline-flex items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-0.5">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Global search"
                className="sm:hidden h-9 w-9 min-h-9 min-w-9 rounded-full"
                onClick={() => setCmdOpen(true)}
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                aria-label="Toggle language"
                onClick={() => setLocale(locale === "en" ? "hi" : "en")}
                title={locale === "en" ? "Switch to Hindi" : "Switch to English"}
                className="h-9 min-h-9 px-2.5 rounded-full text-xs gap-1"
              >
                <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="uppercase font-mono-num">{locale}</span>
              </Button>

              <Button
                variant="ghost"
                size="icon"
                aria-label="Toggle dark or light mode"
                onClick={() => setMode(mode === "dark" ? "light" : "dark")}
                className="h-9 w-9 min-h-9 min-w-9 rounded-full"
              >
                {mode === "dark" ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              disabled={signingOut}
              onClick={() => handleSignOut(true)}
              className="hidden lg:inline-flex text-xs text-[var(--text-muted)] hover:text-red-400"
            >
              {dict.nav.signOutAll}
            </Button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className={cn(
            "flex-1 px-4 md:px-8 py-6 max-w-7xl w-full mx-auto focus:outline-none transition-opacity duration-150",
            pendingHref ? "opacity-75" : "opacity-100"
          )}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile bottom navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-glass)] backdrop-blur-xl px-2 py-1.5 flex items-center justify-around"
      >
        {navItems.slice(0, 5).map((item) => {
          const Icon = ICONS[item.icon];
          const active =
            effectivePath === item.href || (item.href !== rootHref && effectivePath.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => {
                if (pathname !== item.href) setPendingHref(item.href);
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center min-h-11 min-w-12 rounded-xl px-2 py-1 text-[10px] font-medium transition-colors active:scale-95",
                active
                  ? "text-[var(--accent-primary)] bg-[var(--accent-glow)]/60"
                  : "text-[var(--text-secondary)]"
              )}
            >
              <Icon className="h-4 w-4 mb-0.5" aria-hidden="true" />
              <span className="truncate max-w-[56px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} actions={paletteActions} />
    </div>
  );
}
