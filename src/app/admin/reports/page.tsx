import React from "react";
import { redirect } from "next/navigation";
import { Download, FileSpreadsheet } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { formatDisplayDate } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { AdminAnalyticsCharts } from "@/components/admin/AdminAnalyticsCharts";

export default async function AdminReportsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isDeptMgr = user.roleCode === "department_manager";
  const deptParams = isDeptMgr ? [user.departmentId] : [];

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

  const employeeProgress = dbAll<{
    employee_code: string;
    full_name: string;
    department_name: string;
    current_level_number: number;
    total_xp: number;
    completed_courses: number;
    avg_score: number | null;
    certs: number;
    training_deadline: string | null;
  }>(
    `SELECT e.employee_id as employee_code, e.full_name, d.name as department_name,
            e.current_level_number, e.total_xp, e.training_deadline,
            (SELECT COUNT(*) FROM employee_enrolments ee WHERE ee.user_id = e.user_id AND ee.status = 'completed') as completed_courses,
            (SELECT ROUND(AVG(score_percent), 1) FROM quiz_attempts qa WHERE qa.user_id = e.user_id) as avg_score,
            (SELECT COUNT(*) FROM certificates c WHERE c.user_id = e.user_id AND c.status = 'active') as certs
     FROM employees e
     JOIN departments d ON d.id = e.department_id
     ${isDeptMgr ? "WHERE e.department_id = ?" : ""}
     ORDER BY e.total_xp DESC`,
    deptParams
  );

  return (
    <AuthenticatedShell
      requireAdminRoles={["super_admin", "hr_admin", "training_admin", "department_manager"]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              MANAGEMENT REPORTING & EXPORTS
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
              Reports & Training Analytics
            </h1>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <a
              href="/api/admin/reports/export?format=csv"
              className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
            >
              <Download className="h-4 w-4" /> Export CSV Report
            </a>
            <a
              href="/api/admin/reports/export?format=xls"
              className="inline-flex items-center gap-2 rounded-xl border border-[#41D9FF]/40 bg-[#141F30] px-4 py-2.5 text-xs font-semibold text-[#41D9FF]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export Excel (.xls)
            </a>
          </div>
        </div>

        <AdminAnalyticsCharts departmentStats={deptStats} />

        <div className="panel-surface rounded-2xl overflow-hidden">
          <div className="border-b border-white/10 bg-[#101827] px-5 py-3.5 text-sm font-semibold text-[#F5F7FA]">
            Employee Training Compliance Matrix ({employeeProgress.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[10px] uppercase text-[#AAB6C6]">
                <tr>
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Completed</th>
                  <th className="px-4 py-3">Avg Quiz</th>
                  <th className="px-4 py-3">Certs</th>
                  <th className="px-4 py-3">Deadline</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {employeeProgress.map((r) => (
                  <tr key={r.employee_code} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-[#41D9FF]">{r.employee_code}</td>
                    <td className="px-4 py-3 font-semibold text-[#F5F7FA]">{r.full_name}</td>
                    <td className="px-4 py-3 text-[#AAB6C6]">{r.department_name}</td>
                    <td className="px-4 py-3 font-mono">L{String(r.current_level_number).padStart(2, "0")}</td>
                    <td className="px-4 py-3 font-mono text-[#25C481]">{r.completed_courses}</td>
                    <td className="px-4 py-3 font-mono">{r.avg_score ?? "—"}%</td>
                    <td className="px-4 py-3 font-mono text-[#41D9FF]">{r.certs}</td>
                    <td className="px-4 py-3 font-mono text-[#FFB547] whitespace-nowrap">
                      {r.training_deadline ? formatDisplayDate(r.training_deadline) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
