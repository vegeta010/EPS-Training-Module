"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Map,
  BookOpen,
  Gamepad2,
  Puzzle,
  Factory,
  ClipboardCheck,
  Award,
  Trophy,
  BadgeCheck,
  History,
  User,
  Bell,
  HelpCircle,
  Shield,
  Video,
  Users,
  Building2,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Flame,
  Zap,
  Bot,
  FileCheck2,
  FileQuestion,
} from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { LearningCompanionDrawer } from "@/components/ai/LearningCompanionDrawer";

export interface ShellUser {
  userId: string;
  email: string;
  roleCode: string;
  roleName: string;
  employeeCode: string;
  fullName: string;
  departmentName: string;
  designation: string;
  currentLevelNumber: number;
  totalXp: number;
  currentStreak: number;
  preferredLanguage: "en" | "hi";
  reducedMotion: boolean;
  avatarInitials: string;
  unreadNotifications?: number;
}

const LEARNER_NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/journey", label: "Learning Journey", icon: Map },
  { href: "/courses", label: "Courses", icon: BookOpen },
  { href: "/videos", label: "Video Series", icon: Video },
  { href: "/activities", label: "Activities", icon: Puzzle },
  { href: "/games", label: "EPS Games", icon: Gamepad2 },
  { href: "/simulation", label: "3D Simulation", icon: Factory },
  { href: "/quizzes", label: "Assessments", icon: ClipboardCheck },
  { href: "/results", label: "Results", icon: FileCheck2 },
  { href: "/achievements", label: "Achievements", icon: Award },
  { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { href: "/certificates", label: "Certificates", icon: BadgeCheck },
  { href: "/history", label: "Learning History", icon: History },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/help", label: "Help & Support", icon: HelpCircle },
];

const ADMIN_NAV = [
  { href: "/admin", label: "Admin Overview", icon: Shield, roles: ["super_admin", "hr_admin", "training_admin", "department_manager", "trainer"] },
  { href: "/admin/courses", label: "Course Studio", icon: BookOpen, roles: ["super_admin", "training_admin", "trainer"] },
  { href: "/admin/videos", label: "Video Library", icon: Video, roles: ["super_admin", "training_admin", "trainer"] },
  { href: "/admin/quizzes", label: "Quizzes & Activities", icon: FileQuestion, roles: ["super_admin", "training_admin", "trainer"] },
  { href: "/admin/employees", label: "Employees", icon: Users, roles: ["super_admin", "hr_admin", "training_admin", "department_manager"] },
  { href: "/admin/departments", label: "Departments & Paths", icon: Building2, roles: ["super_admin", "hr_admin", "training_admin"] },
  { href: "/admin/reports", label: "Reports & Analytics", icon: BarChart3, roles: ["super_admin", "hr_admin", "training_admin", "department_manager"] },
  { href: "/admin/certificates", label: "Certificates Admin", icon: BadgeCheck, roles: ["super_admin", "hr_admin", "training_admin"] },
  { href: "/admin/settings", label: "Settings & RBAC", icon: Settings, roles: ["super_admin"] },
];

export function AppShell({
  user,
  children,
  currentLessonId,
}: {
  user: ShellUser;
  children: React.ReactNode;
  currentLessonId?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleAdminNav = ADMIN_NAV.filter((item) =>
    item.roles.includes(user.roleCode)
  );

  useEffect(() => {
    if (user.reducedMotion) {
      document.documentElement.classList.add("reduced-motion");
    } else {
      document.documentElement.classList.remove("reduced-motion");
    }
  }, [user.reducedMotion]);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0B111C] border-r border-white/[0.07]">
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/[0.07]">
        <Link href="/dashboard" onClick={() => setMobileOpen(false)}>
          <BrandLogo showSlotTag={false} />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-[#AAB6C6] hover:text-white"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6" aria-label="Primary navigation">
        <div>
          <p className="px-3 mb-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#AAB6C6]/70">
            Academy Portal
          </p>
          <div className="space-y-0.5">
            {LEARNER_NAV.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href ||
                (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#246BFD]/18 text-[#F5F7FA] border border-[#246BFD]/40"
                      : "text-[#AAB6C6] hover:bg-[#141F30] hover:text-[#F5F7FA] border border-transparent"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${active ? "text-[#41D9FF]" : "text-[#AAB6C6]/80"}`}
                    />
                    {item.label}
                  </span>
                  {item.href === "/notifications" && (user.unreadNotifications ?? 0) > 0 && (
                    <span className="rounded-full bg-[#246BFD] px-1.5 py-0.5 font-mono text-[10px] text-white">
                      {user.unreadNotifications}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>

        {visibleAdminNav.length > 0 && (
          <div>
            <p className="px-3 mb-2 text-[10px] font-mono uppercase tracking-[0.14em] text-[#41D9FF]/80">
              Admin Studio
            </p>
            <div className="space-y-0.5">
              {visibleAdminNav.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/admin" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-[#41D9FF]/14 text-[#41D9FF] border border-[#41D9FF]/35"
                        : "text-[#AAB6C6] hover:bg-[#141F30] hover:text-[#F5F7FA] border border-transparent"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </nav>

      {/* Bottom employee card */}
      <div className="border-t border-white/[0.07] p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-[#141F30] p-2.5 border border-white/[0.06]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#246BFD]/25 font-mono text-xs font-bold text-[#41D9FF] border border-[#246BFD]/40">
            {user.avatarInitials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#F5F7FA]" title={user.fullName}>
              {user.fullName}
            </p>
            <p className="font-mono text-[10px] text-[#AAB6C6] leading-tight mt-0.5">
              {user.employeeCode}
            </p>
            <p
              className="text-[11px] text-[#AAB6C6] leading-tight break-words"
              title={user.departmentName}
            >
              {user.departmentName}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            title="Sign out"
            className="rounded-lg p-1.5 text-[#AAB6C6] hover:bg-[#FF5D68]/15 hover:text-[#FF5D68]"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070B12] text-[#F5F7FA] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div
            className="flex-1 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Industrial HUD Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0B111C]/90 px-4 lg:px-8 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-white/10 bg-[#141F30] p-2 text-[#F5F7FA]"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs">
              <span className="rounded-md border border-[#41D9FF]/25 bg-[#141F30] px-2 py-1 font-mono text-[10px] text-[#41D9FF]">
                LVL {String(user.currentLevelNumber).padStart(2, "0")}
              </span>
              <span className="text-[#AAB6C6] truncate max-w-[260px]">
                {user.roleName} • {user.departmentName}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* XP telemetry */}
            <Link
              href="/achievements"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141F30] px-3 py-1.5 text-xs font-mono text-[#F5F7FA] hover:border-[#41D9FF]/40"
              title="Experience Points"
            >
              <Zap className="h-3.5 w-3.5 text-[#41D9FF]" />
              {user.totalXp.toLocaleString()} XP
            </Link>

            {/* Streak */}
            <Link
              href="/achievements"
              className="hidden md:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141F30] px-3 py-1.5 text-xs font-mono text-[#FFB547] hover:border-[#FFB547]/40"
              title="Learning Streak"
            >
              <Flame className="h-3.5 w-3.5" />
              {user.currentStreak}d
            </Link>

            {/* AI Companion button */}
            <button
              type="button"
              onClick={() => setCompanionOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#246BFD]/50 bg-[#246BFD]/20 px-3 py-1.5 text-xs font-semibold text-[#F5F7FA] hover:bg-[#246BFD]/35 transition-colors"
            >
              <Bot className="h-4 w-4 text-[#41D9FF]" />
              <span className="hidden sm:inline">Learning Companion</span>
            </button>

            {/* Notifications */}
            <Link
              href="/notifications"
              className="relative rounded-lg border border-white/10 bg-[#141F30] p-2 text-[#AAB6C6] hover:border-[#41D9FF]/40 hover:text-white"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(user.unreadNotifications ?? 0) > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#246BFD] px-1 font-mono text-[9px] font-bold text-white">
                  {user.unreadNotifications}
                </span>
              )}
            </Link>
          </div>
        </header>

        <main className="flex-1 industrial-grid px-4 pt-6 pb-20 lg:px-8 lg:pt-8 lg:pb-24">
          <div className="mx-auto max-w-7xl">{children}</div>
        </main>
      </div>

      <LearningCompanionDrawer
        open={companionOpen}
        onClose={() => setCompanionOpen(false)}
        initialLanguage={user.preferredLanguage}
        currentLessonId={currentLessonId}
      />
    </div>
  );
}
