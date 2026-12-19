import React from "react";
import { dbAll, dbGet } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { QuizActivityStudioClient } from "@/components/admin/QuizActivityStudioClient";

export default async function AdminQuizzesPage() {
  const quizzes = dbAll<{ id: string; title: string; passing_score: number }>(
    `SELECT id, title, passing_score FROM quizzes ORDER BY created_at ASC`
  );
  const courses = dbAll<{ id: string; title: string }>(
    `SELECT id, title FROM courses WHERE is_archived = 0 ORDER BY level_number ASC`
  );
  const questionCount = dbGet<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM questions`)?.cnt ?? 0;
  const activityCount = dbGet<{ cnt: number }>(`SELECT COUNT(*) as cnt FROM activities`)?.cnt ?? 0;

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin", "training_admin", "trainer"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            ASSESSMENT & ACTIVITY AUTHORING
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Question Bank & No-Code Activity Studio
          </h1>
        </div>
        <QuizActivityStudioClient
          quizzes={quizzes}
          courses={courses}
          questionCount={questionCount}
          activityCount={activityCount}
        />
      </div>
    </AuthenticatedShell>
  );
}
