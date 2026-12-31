import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet } from "@/lib/db";
import { getCurriculumBannerState, isCourseDemo } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner } from "@/components/ui/Primitives";
import { QuizPlayer } from "@/components/quiz/QuizPlayer";

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { quizId } = await params;

  const quiz = dbGet<{
    id: string;
    course_id: string | null;
    slug: string;
    title: string;
    description: string;
    passing_score: number;
    max_attempts: number;
    time_limit_seconds: number | null;
    feedback_mode: string;
  }>(`SELECT * FROM quizzes WHERE id = ? OR slug = ?`, [quizId, quizId]);

  if (!quiz) notFound();

  const attemptsUsed =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM quiz_attempts WHERE user_id = ? AND quiz_id = ?`,
      [user.userId, quiz.id]
    )?.cnt ?? 0;

  const qRows = dbAll<{
    id: string;
    question_type: string;
    prompt: string;
    scenario_context: string | null;
    image_asset_key: string | null;
    difficulty: string;
    points: number;
  }>(
    `SELECT id, question_type, prompt, scenario_context, image_asset_key, difficulty, points
     FROM questions WHERE quiz_id = ? ORDER BY sequence_order ASC`,
    [quiz.id]
  );

  // Never send is_correct or correct_answer_json to the browser before submission!
  // For matching questions, detach match_target from individual option rows and pass sorted matchChoices.
  const questions = qRows.map((q) => {
    const rawOpts = dbAll<{
      id: string;
      option_key: string;
      label: string;
      match_target: string | null;
    }>(
      `SELECT id, option_key, label, match_target FROM answer_options WHERE question_id = ? ORDER BY sequence_order ASC`,
      [q.id]
    );

    if (q.question_type === "matching") {
      const matchChoices = rawOpts
        .map((o) => o.match_target)
        .filter((t): t is string => Boolean(t))
        .sort((a, b) => a.localeCompare(b));
      return {
        ...q,
        matchChoices,
        options: rawOpts.map((o) => ({
          id: o.id,
          option_key: o.option_key,
          label: o.label,
          match_target: null,
        })),
      };
    }

    return {
      ...q,
      options: rawOpts,
    };
  });

  const isSafetyQuiz = quiz.course_id === "crs_lvl_07" || quiz.slug === "level-07-assessment";
  const effectiveTimeLimit = isSafetyQuiz ? null : quiz.time_limit_seconds;
  const banner = getCurriculumBannerState();
  const showBanner = quiz.course_id ? isCourseDemo(quiz.course_id) : banner.show;

  return (
    <AuthenticatedShell>
      <div className="space-y-5">
        <Link
          href="/quizzes"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C6] hover:text-[#41D9FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Assessments
        </Link>

        <DemoBanner show={showBanner} title={banner.title || "CURRICULUM REVIEW ACTIVE"} compact />

        {isSafetyQuiz && (
          <div className="rounded-xl border border-[#FF5D68]/40 bg-[#FF5D68]/[0.08] p-4 flex items-start gap-3 text-xs">
            <ShieldAlert className="h-5 w-5 text-[#FF5D68] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono font-bold uppercase tracking-wider text-[#FF5D68]">
                MANDATORY EHS SAFETY DISCLAIMER — UNTIMED ASSESSMENT (NO COUNTDOWN TIMER)
              </p>
              <p className="text-[#F5F7FA] leading-relaxed">
                Digital training is awareness-only and never replaces practical site EHS induction,
                LOTO permits, or approved EPACK site emergency procedures. Safety assessments omit
                countdown timers so you can evaluate every hazard carefully.
              </p>
            </div>
          </div>
        )}

        <div>
          <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">{quiz.title}</h1>
          <p className="text-xs text-[#AAB6C6] mt-1">{quiz.description}</p>
        </div>

        <QuizPlayer
          quiz={{
            ...quiz,
            time_limit_seconds: effectiveTimeLimit,
            attemptsUsed,
            questions,
          }}
        />
      </div>
    </AuthenticatedShell>
  );
}
