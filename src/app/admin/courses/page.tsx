import React from "react";
import { dbAll } from "@/lib/db";
import masterSeed from "@/lib/db/epack_antigravity_seed_data.json";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { CourseStudioClient } from "@/components/admin/CourseStudioClient";

export default async function AdminCoursesPage() {
  const courses = dbAll<{
    id: string;
    slug: string;
    title: string;
    level_number: number;
    version: number;
    category: string;
    passing_score: number;
    approval_status: string;
    is_archived: number;
    lesson_count: number;
  }>(
    `SELECT c.id, c.slug, c.title, c.level_number, c.version, c.category,
            c.passing_score, c.approval_status, c.is_archived,
            (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
     FROM courses c
     ORDER BY c.level_number ASC, c.created_at ASC`
  );

  const departments = dbAll<{ id: string; name: string }>(
    `SELECT id, name FROM departments ORDER BY name ASC`
  );

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin", "training_admin", "trainer"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            NO-CODE CURRICULUM & VERSION CONTROL
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Course & Lesson Management Studio
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Create courses, bump course versions (preserving employee completion history), assign
            training to departments, and import approved EPACK lesson scripts.
          </p>
        </div>
        <CourseStudioClient
          courses={courses}
          departments={departments}
          technicalReviewFlags={masterSeed.technical_review_flags}
        />
      </div>
    </AuthenticatedShell>
  );
}
