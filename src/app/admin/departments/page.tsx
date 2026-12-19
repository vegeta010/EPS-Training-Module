import React from "react";
import { dbAll } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DepartmentStudioClient } from "@/components/admin/DepartmentStudioClient";

export default async function AdminDepartmentsPage() {
  const departments = dbAll<{
    id: string;
    code: string;
    name: string;
    description: string;
    member_count: number;
  }>(
    `SELECT d.id, d.code, d.name, d.description,
            (SELECT COUNT(*) FROM employees e WHERE e.department_id = d.id) as member_count
     FROM departments d ORDER BY d.name ASC`
  );

  const paths = dbAll<{
    id: string;
    title: string;
    description: string;
    department_name: string | null;
    course_count: number;
  }>(
    `SELECT lp.id, lp.title, lp.description, d.name as department_name,
            (SELECT COUNT(*) FROM learning_path_courses lpc WHERE lpc.learning_path_id = lp.id) as course_count
     FROM learning_paths lp
     LEFT JOIN departments d ON d.id = lp.department_id
     ORDER BY lp.is_common DESC, lp.title ASC`
  );

  const courses = dbAll<{ id: string; title: string; level_number: number }>(
    `SELECT id, title, level_number FROM courses WHERE is_archived = 0 ORDER BY level_number ASC`
  );

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin", "hr_admin", "training_admin"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            ROLE & DEPARTMENT CURRICULUM ARCHITECTURE
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Department & Learning Path Management
          </h1>
        </div>
        <DepartmentStudioClient departments={departments} paths={paths} courses={courses} />
      </div>
    </AuthenticatedShell>
  );
}
