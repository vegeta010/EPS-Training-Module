import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Award,
  Sparkles,
  ArrowRight,
  RotateCcw,
  BookOpen,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet, safeJsonParse } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { StatusPill } from "@/components/ui/Primitives";

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { attemptId } = await params;

  const attempt = dbGet<{
    id: string;
    user_id: string;
    quiz_id: string;
    quiz_slug: string;
    quiz_title: string;
    course_id: string | null;
    passing_score: number;
    attempt_number: number;
    score_percent: number;
    points_earned: number;
    points_possible: number;
    passed: number;
    xp_awarded: number;
    submitted_at: string;
  }>(
    `SELECT qa.*, q.slug as quiz_slug, q.title as quiz_title, q.course_id, q.passing_score
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.id = ?`,
    [attemptId]
  );

  if (!attempt) notFound();
  if (
    attempt.user_id !== user.userId &&
    !["super_admin", "hr_admin", "training_admin", "trainer"].includes(user.roleCode)
  ) {
    redirect("/results");
  }

  const answers = dbAll<{
    id: string;
    question_id: string;
    prompt: string;
    question_type: string;
    submitted_answer_json: string;
    correct_answer_json: string;
    explanation: string;
    reference_lesson_id: string | null;
    is_correct: number;
    points_earned: number;
    points: number;
  }>(
    `SELECT ans.id, ans.question_id, q.prompt, q.question_type,
            ans.submitted_answer_json, q.correct_answer_json, q.explanation,
            q.reference_lesson_id, ans.is_correct, ans.points_earned, q.points
     FROM quiz_answers ans
     JOIN questions q ON q.id = ans.question_id
     WHERE ans.attempt_id = ?
     ORDER BY q.sequence_order ASC`,
    [attempt.id]
  );

  const cert = attempt.course_id
    ? dbGet<{ certificate_code: string }>(
        `SELECT certificate_code FROM certificates WHERE user_id = ? AND course_id = ? AND status = 'active' LIMIT 1`,
        [attempt.user_id, attempt.course_id]
      )
    : null;

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        {/* Verdict Hero */}
        <div
          className={`panel-surface rounded-2xl p-6 sm:p-8 border ${
            attempt.passed ? "border-[#25C481]/40" : "border-[#FF5D68]/40"
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="flex items-start gap-4">
              {attempt.passed ? (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#25C481]/20 text-[#25C481]">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FF5D68]/20 text-[#FF5D68]">
                  <XCircle className="h-8 w-8" />
                </div>
              )}
              <div>
                <StatusPill variant={attempt.passed ? "success" : "error"}>
                  {attempt.passed ? "ASSESSMENT PASSED" : "BELOW PASSING THRESHOLD"}
                </StatusPill>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-2">
                  {attempt.quiz_title}
                </h1>
                <p className="text-xs text-[#AAB6C6] mt-1 font-mono">
                  Score: {attempt.score_percent}% ({attempt.points_earned}/{attempt.points_possible}{" "}
                  pts) • Required: {attempt.passing_score}% • Attempt #{attempt.attempt_number}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {attempt.xp_awarded > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/12 px-4 py-2.5 font-mono text-xs font-bold text-[#41D9FF]">
                  <Sparkles className="h-4 w-4" /> +{attempt.xp_awarded} XP Earned
                </span>
              )}
              {cert && (
                <Link
                  href="/certificates"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25C481] px-4 py-2.5 text-xs font-bold text-[#070B12]"
                >
                  <Award className="h-4 w-4" /> View Certificate ({cert.certificate_code})
                </Link>
              )}
              <Link
                href={`/quizzes/${attempt.quiz_slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-xs font-semibold text-[#F5F7FA]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
              </Link>
              <Link
                href="/journey"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2.5 text-xs font-semibold text-white"
              >
                Continue Journey <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Question-by-Question Review */}
        <div className="space-y-3.5">
          <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
            Question-by-Question Feedback & Learning References
          </h2>

          {answers.map((a, idx) => {
            const sub = safeJsonParse<unknown>(a.submitted_answer_json, null);
            const corr = safeJsonParse<unknown>(a.correct_answer_json, null);
            return (
              <div
                key={a.id}
                className="panel-surface rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    {a.is_correct ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#25C481] mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 shrink-0 text-[#FF5D68] mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-[#F5F7FA]">
                        Q{idx + 1}. {a.prompt}
                      </p>
                      <div className="mt-2 grid sm:grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-[#0B1220] border border-white/[0.06] p-2.5">
                          <span className="text-[10px] font-mono text-[#AAB6C6]">YOUR ANSWER</span>
                          <p className="mt-0.5 text-[#F5F7FA] break-words">
                            {typeof sub === "string" ? sub : JSON.stringify(sub)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-[#0B1220] border border-[#25C481]/20 p-2.5">
                          <span className="text-[10px] font-mono text-[#25C481]">CORRECT ANSWER</span>
                          <p className="mt-0.5 text-[#F5F7FA] break-words">
                            {typeof corr === "string" ? corr : JSON.stringify(corr)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-[#41D9FF] shrink-0">
                    {a.points_earned}/{a.points} pts
                  </span>
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-[#0B1220] px-4 py-3 text-xs text-[#AAB6C6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span>
                    <strong className="text-[#F5F7FA]">Explanation:</strong> {a.explanation}
                  </span>
                  {a.reference_lesson_id && (
                    <Link
                      href={`/lessons/${a.reference_lesson_id}`}
                      className="inline-flex items-center gap-1 text-[#41D9FF] hover:underline shrink-0"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Review Lesson
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
