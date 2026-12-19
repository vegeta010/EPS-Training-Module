import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { EmployeeManagementClient } from "@/components/admin/EmployeeManagementClient";
import { StatusPill } from "@/components/ui/Primitives";

export default async function AdminEmployeesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const isDeptMgr = user.roleCode === "department_manager";
  const canEdit = ["super_admin", "hr_admin"].includes(user.roleCode);

  const employees = dbAll<{
    user_id: string;
    employee_code: string;
    full_name: string;
    email: string;
    role_code: string;
    role_name: string;
    department_id: string;
    department_name: string;
    designation: string;
    training_deadline: string | null;
    current_level_number: number;
    total_xp: number;
    is_active: number;
  }>(
    `SELECT u.id as user_id, e.employee_id as employee_code, e.full_name, u.email,
            r.code as role_code, r.name as role_name, e.department_id, d.name as department_name,
            e.designation, e.training_deadline, e.current_level_number, e.total_xp, u.is_active
     FROM users u
     JOIN roles r ON r.id = u.role_id
     JOIN employees e ON e.user_id = u.id
     JOIN departments d ON d.id = e.department_id
     ${isDeptMgr ? "WHERE e.department_id = ?" : ""}
     ORDER BY e.full_name ASC`,
    isDeptMgr ? [user.departmentId] : []
  );

  const departments = dbAll<{ id: string; name: string }>(
    `SELECT id, name FROM departments ORDER BY name ASC`
  );
  const paths = dbAll<{ id: string; title: string }>(
    `SELECT id, title FROM learning_paths ORDER BY title ASC`
  );

  return (
    <AuthenticatedShell
      requireAdminRoles={["super_admin", "hr_admin", "training_admin", "department_manager"]}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              WORKFORCE DIRECTORY & ENROLMENT
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
              Employee Management
            </h1>
          </div>
          {isDeptMgr && (
            <StatusPill variant="warning">Scoped to {user.departmentName} Department</StatusPill>
          )}
        </div>
        <EmployeeManagementClient
          employees={employees}
          departments={departments}
          paths={paths}
          canEdit={canEdit}
        />
      </div>
    </AuthenticatedShell>
  );
}
