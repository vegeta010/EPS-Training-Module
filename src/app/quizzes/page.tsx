import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardCheck, CheckCircle2, ArrowRight, Timer } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, StatusPill } from "@/components/ui/Primitives";

export default async function QuizzesListPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const quizzes = dbAll<{
    id: string;
    slug: string;
    title: string;
    description: string;
    is_final_assessment: number;
    passing_score: number;
    max_attempts: number;
    time_limit_seconds: number | null;
    xp_reward: number;
    question_count: number;
    attempts_used: number;
    best_score: number | null;
    passed_any: number;
  }>(
    `SELECT q.*,
            (SELECT COUNT(*) FROM questions qq WHERE qq.quiz_id = q.id) as question_count,
            (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as attempts_used,
            (SELECT MAX(score_percent) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as best_score,
            (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ? AND qa.passed = 1) as passed_any
     FROM quizzes q
     ORDER BY q.course_id ASC, q.is_final_assessment ASC, q.created_at ASC`,
    [user.userId, user.userId, user.userId]
  );

  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner show={banner.show} title={banner.title} message={banner.message} />
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            ASSESSMENT & VERIFICATION ENGINE
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Quizzes & Certification Assessments
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Supports MCQ, multi-select, true/false, fill-in-the-blank, matching, image-based,
            scenario-based, and ordering questions with server-side grading.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((q) => (
            <div
              key={q.id}
              className="panel-surface rounded-2xl p-6 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill variant={q.is_final_assessment ? "cyan" : "info"}>
                    {q.is_final_assessment ? "Final Assessment" : "Knowledge Check"}
                  </StatusPill>
                  {q.passed_any > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#25C481]" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4 text-[#AAB6C6]" />
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">{q.title}</h2>
                <p className="text-xs text-[#AAB6C6] leading-relaxed">{q.description}</p>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/[0.07]">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#AAB6C6]">
                  <span>{q.question_count} Questions</span>
                  <span>Pass: {q.passing_score}%</span>
                  <span>+{q.xp_reward} XP</span>
                  {q.time_limit_seconds && (
                    <span className="inline-flex items-center gap-1 text-[#FFB547]">
                      <Timer className="h-3 w-3" /> {Math.round(q.time_limit_seconds / 60)}m
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#AAB6C6]">
                  <span>
                    Attempts: {q.attempts_used}/{q.max_attempts}
                  </span>
                  {q.best_score !== null && (
                    <span className="font-mono text-[#41D9FF]">Best: {q.best_score}%</span>
                  )}
                </div>

                <Link
                  href={`/quizzes/${q.slug}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#246BFD] py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
                >
                  {q.passed_any > 0 ? "Retake for Higher Score" : "Start Assessment"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
