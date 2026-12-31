import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Users,
  BookOpen,
  BadgeCheck,
  AlertTriangle,
  BarChart3,
  Video,
  FileQuestion,
  Shield,
  ArrowRight,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet } from "@/lib/db";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { AdminAnalyticsCharts } from "@/components/admin/AdminAnalyticsCharts";
import { StatusPill } from "@/components/ui/Primitives";

export default async function AdminDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isDeptMgr = user.roleCode === "department_manager";
  const deptFilter = isDeptMgr ? "WHERE e.department_id = ?" : "";
  const deptParams = isDeptMgr ? [user.departmentId] : [];

  const totalEmployees =
    dbGet<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM employees e ${deptFilter}`, deptParams)
      ?.cnt ?? 0;

  const enrolledCount =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(DISTINCT ee.user_id) as cnt
       FROM employee_enrolments ee
       JOIN employees e ON e.user_id = ee.user_id
       ${deptFilter}`,
      deptParams
    )?.cnt ?? 0;

  const completedCourses =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM employee_enrolments ee
       JOIN employees e ON e.user_id = ee.user_id
       WHERE ee.status = 'completed' ${isDeptMgr ? "AND e.department_id = ?" : ""}`,
      deptParams
    )?.cnt ?? 0;

  const pendingEnrolments =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM employee_enrolments ee
       JOIN employees e ON e.user_id = ee.user_id
       WHERE ee.status IN ('unlocked','in_progress') ${isDeptMgr ? "AND e.department_id = ?" : ""}`,
      deptParams
    )?.cnt ?? 0;

  const avgQuizScore =
    dbGet<{ avg: number | null }>(
      `SELECT ROUND(AVG(qa.score_percent), 1) as avg
       FROM quiz_attempts qa
       JOIN employees e ON e.user_id = qa.user_id
       ${deptFilter}`,
      deptParams
    )?.avg ?? 0;

  const assessmentFailures =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM quiz_attempts qa
       JOIN employees e ON e.user_id = qa.user_id
       WHERE qa.passed = 0 ${isDeptMgr ? "AND e.department_id = ?" : ""}`,
      deptParams
    )?.cnt ?? 0;

  const certsIssued =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt
       FROM certificates c
       JOIN employees e ON e.user_id = c.user_id
       WHERE c.status = 'active' ${isDeptMgr ? "AND e.department_id = ?" : ""}`,
      deptParams
    )?.cnt ?? 0;

  const totalSeconds =
    dbGet<{ s: number | null }>(
      `SELECT SUM(lp.time_spent_seconds) as s
       FROM lesson_progress lp
       JOIN employees e ON e.user_id = lp.user_id
       ${deptFilter}`,
      deptParams
    )?.s ?? 0;

  const deptStats = dbAll<{
    department: string;
    employees: number;
    avgXp: number;
    completions: number;
  }>(
    `SELECT d.code as department,
            COUNT(DISTINCT e.id) as employees,
            COALESCE(ROUND(AVG(e.total_xp)), 0) as avgXp,
            (SELECT COUNT(*) FROM employee_enrolments ee2 JOIN employees e2 ON e2.user_id = ee2.user_id WHERE e2.department_id = d.id AND ee2.status = 'completed') as completions
     FROM departments d
     LEFT JOIN employees e ON e.department_id = d.id
     ${isDeptMgr ? "WHERE d.id = ?" : ""}
     GROUP BY d.id
     ORDER BY d.name ASC`,
    deptParams
  );

  const recentAudit = dbAll<{
    id: string;
    action: string;
    entity_type: string;
    created_at: string;
    actor_email: string | null;
  }>(
    `SELECT a.id, a.action, a.entity_type, a.created_at, u.email as actor_email
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_user_id
     ORDER BY a.created_at DESC
     LIMIT 8`
  );

  const openTickets = dbAll<{
    id: string;
    subject: string;
    category: string;
    full_name: string;
    created_at: string;
  }>(
    `SELECT t.id, t.subject, t.category, e.full_name, t.created_at
     FROM support_tickets t
     JOIN employees e ON e.user_id = t.user_id
     WHERE t.status = 'open'
     ORDER BY t.created_at DESC
     LIMIT 5`
  );

  return (
    <AuthenticatedShell
      requireAdminRoles={[
        "super_admin",
        "hr_admin",
        "training_admin",
        "department_manager",
        "trainer",
      ]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              EPACK EPS ACADEMY ADMINISTRATION
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
              Administrator Command Center
            </h1>
          </div>
          {isDeptMgr && (
            <StatusPill variant="warning">
              Department Scoped View: {user.departmentName} Only
            </StatusPill>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: Users, label: "Total Employees", value: totalEmployees, sub: `${enrolledCount} enrolled` },
            { icon: BookOpen, label: "Completed / Pending Modules", value: `${completedCourses} / ${pendingEnrolments}`, sub: "Across assigned tracks" },
            { icon: BarChart3, label: "Avg Quiz Score", value: `${avgQuizScore || 0}%`, sub: `${assessmentFailures} failed attempts` },
            { icon: BadgeCheck, label: "Certificates Issued", value: certsIssued, sub: `${Math.max(1, Math.round(totalSeconds / 60))}m logged` },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="panel-surface rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs text-[#AAB6C6]">
                  <span>{k.label}</span>
                  <Icon className="h-4 w-4 text-[#41D9FF]" />
                </div>
                <p className="font-display text-2xl font-bold text-[#F5F7FA] mt-2">{k.value}</p>
                <p className="text-[11px] font-mono text-[#AAB6C6] mt-1">{k.sub}</p>
              </div>
            );
          })}
        </div>

        {/* Analytics Charts */}
        <AdminAnalyticsCharts departmentStats={deptStats} />

        {/* Quick Studio Navigation */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { href: "/admin/courses", icon: BookOpen, title: "Course Studio", sub: "Courses, versions & lessons" },
            { href: "/admin/videos", icon: Video, title: "Video Upload", sub: "MP4 + SRT/VTT subtitles" },
            { href: "/admin/quizzes", icon: FileQuestion, title: "Quizzes & Activities", sub: "No-code question & game builder" },
            { href: "/admin/reports", icon: BarChart3, title: "Export Reports", sub: "CSV & Excel analytics" },
          ].map((q) => {
            const Icon = q.icon;
            return (
              <Link
                key={q.href}
                href={q.href}
                className="panel-surface-interactive rounded-xl p-4 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-[#41D9FF]" />
                  <div>
                    <p className="text-xs font-semibold text-[#F5F7FA]">{q.title}</p>
                    <p className="text-[11px] text-[#AAB6C6]">{q.sub}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-[#AAB6C6]" />
              </Link>
            );
          })}
        </div>

        {/* Audit Trail & Trainer Escalations */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="panel-surface rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#41D9FF]" /> Recent Security & Admin Audit Trail
              </h2>
              <Link href="/admin/settings" className="text-xs text-[#41D9FF] hover:underline">
                Full Log
              </Link>
            </div>
            <div className="space-y-2">
              {recentAudit.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-white/[0.07] bg-[#0B1220] px-3.5 py-2.5 flex items-center justify-between text-xs"
                >
                  <div>
                    <p className="font-mono text-[11px] font-semibold text-[#41D9FF]">{a.action}</p>
                    <p className="text-[11px] text-[#AAB6C6]">
                      {a.actor_email || "System"} • {a.entity_type}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-[#AAB6C6] flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {formatDisplayDateTime(a.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="panel-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-[#FFB547]" /> Open Learner Escalations (
              {openTickets.length})
            </h2>
            <div className="space-y-2">
              {openTickets.map((t) => (
                <div
                  key={t.id}
                  className="rounded-xl border border-white/[0.07] bg-[#0B1220] px-3.5 py-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#F5F7FA]">{t.subject}</span>
                    <StatusPill variant="warning">{t.category}</StatusPill>
                  </div>
                  <p className="text-[11px] text-[#AAB6C6] mt-1">
                    From {t.full_name} • {formatDisplayDate(t.created_at)}
                  </p>
                </div>
              ))}
              {openTickets.length === 0 && (
                <p className="text-xs text-[#AAB6C6]">No open learner escalations.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
