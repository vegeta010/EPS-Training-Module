import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { History, CheckCircle2, PlayCircle, Puzzle, ClipboardCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { StatusPill } from "@/components/ui/Primitives";

export default async function LearningHistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const lessons = dbAll<{
    id: string;
    lesson_id: string;
    lesson_title: string;
    course_title: string;
    course_version: number;
    status: string;
    updated_at: string;
  }>(
    `SELECT lp.id, lp.lesson_id, l.title as lesson_title, c.title as course_title,
            lp.course_version, lp.status, lp.updated_at
     FROM lesson_progress lp
     JOIN lessons l ON l.id = lp.lesson_id
     JOIN courses c ON c.id = lp.course_id
     WHERE lp.user_id = ?
     ORDER BY lp.updated_at DESC
     LIMIT 30`,
    [user.userId]
  );

  const activities = dbAll<{
    id: string;
    activity_title: string;
    activity_slug: string;
    score_percent: number;
    passed: number;
    xp_awarded: number;
    created_at: string;
  }>(
    `SELECT aa.id, a.title as activity_title, a.slug as activity_slug,
            aa.score_percent, aa.passed, aa.xp_awarded, aa.created_at
     FROM activity_attempts aa
     JOIN activities a ON a.id = aa.activity_id
     WHERE aa.user_id = ?
     ORDER BY aa.created_at DESC
     LIMIT 30`,
    [user.userId]
  );

  const quizzes = dbAll<{
    id: string;
    quiz_title: string;
    course_version: number;
    attempt_number: number;
    score_percent: number;
    passed: number;
    submitted_at: string;
  }>(
    `SELECT qa.id, q.title as quiz_title, qa.course_version, qa.attempt_number,
            qa.score_percent, qa.passed, qa.submitted_at
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.user_id = ?
     ORDER BY qa.submitted_at DESC
     LIMIT 30`,
    [user.userId]
  );

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            VERSION-PRESERVED TRAINING RECORD
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            My Learning History
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Your complete personal record of completed lessons, interactive activity attempts, and
            graded assessments — preserved across course version updates.
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Lessons History */}
          <div className="panel-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
              <PlayCircle className="h-4 w-4 text-[#41D9FF]" /> Lesson Progress ({lessons.length})
            </h2>
            {lessons.map((l) => (
              <Link
                key={l.id}
                href={`/lessons/${l.lesson_id}`}
                className="block rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] text-[#41D9FF]">
                    v{l.course_version}.0
                  </span>
                  <StatusPill variant={l.status === "completed" ? "success" : "info"}>
                    {l.status === "completed" ? "Completed" : "In Progress"}
                  </StatusPill>
                </div>
                <p className="text-xs font-semibold text-[#F5F7FA] mt-1">{l.lesson_title}</p>
                <p className="text-[11px] text-[#AAB6C6] mt-0.5">
                  {l.course_title} • {formatDisplayDate(l.updated_at)}
                </p>
              </Link>
            ))}
            {lessons.length === 0 && (
              <p className="text-xs text-[#AAB6C6]">No lessons started yet.</p>
            )}
          </div>

          {/* Activities & Games History */}
          <div className="panel-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
              <Puzzle className="h-4 w-4 text-[#41D9FF]" /> Activities & Games ({activities.length})
            </h2>
            {activities.map((a) => (
              <Link
                key={a.id}
                href={`/activities/${a.activity_slug}`}
                className="block rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#AAB6C6]">
                    {formatDisplayDate(a.created_at)}
                  </span>
                  <StatusPill variant={a.passed ? "success" : "warning"}>
                    {a.score_percent}%
                  </StatusPill>
                </div>
                <p className="text-xs font-semibold text-[#F5F7FA] mt-1">{a.activity_title}</p>
                {a.xp_awarded > 0 && (
                  <p className="font-mono text-[10px] text-[#25C481] mt-1">+{a.xp_awarded} XP</p>
                )}
              </Link>
            ))}
            {activities.length === 0 && (
              <p className="text-xs text-[#AAB6C6]">No interactive activity attempts yet.</p>
            )}
          </div>

          {/* Quiz Attempts */}
          <div className="panel-surface rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#41D9FF]" /> Assessments ({quizzes.length})
            </h2>
            {quizzes.map((q) => (
              <Link
                key={q.id}
                href={`/results/${q.id}`}
                className="block rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/40"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-[#41D9FF]">
                    Attempt #{q.attempt_number} • v{q.course_version}.0
                  </span>
                  <StatusPill variant={q.passed ? "success" : "error"}>
                    {q.score_percent}%
                  </StatusPill>
                </div>
                <p className="text-xs font-semibold text-[#F5F7FA] mt-1">{q.quiz_title}</p>
                <p className="text-[11px] text-[#AAB6C6] mt-0.5 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-[#41D9FF]" />{" "}
                  {formatDisplayDateTime(q.submitted_at)}
                </p>
              </Link>
            ))}
            {quizzes.length === 0 && (
              <p className="text-xs text-[#AAB6C6] flex items-center gap-1.5">
                <History className="h-3.5 w-3.5" /> No quiz attempts recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
