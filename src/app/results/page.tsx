import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { formatDisplayDateTime } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { StatusPill } from "@/components/ui/Primitives";

export default async function ResultsIndexPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const attempts = dbAll<{
    id: string;
    quiz_title: string;
    attempt_number: number;
    score_percent: number;
    passed: number;
    xp_awarded: number;
    submitted_at: string;
  }>(
    `SELECT qa.id, q.title as quiz_title, qa.attempt_number, qa.score_percent,
            qa.passed, qa.xp_awarded, qa.submitted_at
     FROM quiz_attempts qa
     JOIN quizzes q ON q.id = qa.quiz_id
     WHERE qa.user_id = ?
     ORDER BY qa.submitted_at DESC`,
    [user.userId]
  );

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            ASSESSMENT RESULTS & FEEDBACK
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            My Learning Results
          </h1>
        </div>

        {attempts.length === 0 ? (
          <div className="panel-surface rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-[#F5F7FA] font-semibold">
              No assessment attempts recorded yet.
            </p>
            <p className="text-xs text-[#AAB6C6]">
              Complete a knowledge check or Level 01 Final Assessment to see detailed question-by-question
              explanations here.
            </p>
            <Link
              href="/quizzes"
              className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Browse Assessments <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {attempts.map((a) => (
              <Link
                key={a.id}
                href={`/results/${a.id}`}
                className="panel-surface-interactive rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  {a.passed ? (
                    <CheckCircle2 className="h-6 w-6 text-[#25C481]" />
                  ) : (
                    <XCircle className="h-6 w-6 text-[#FF5D68]" />
                  )}
                  <div>
                    <h2 className="text-sm font-semibold text-[#F5F7FA]">{a.quiz_title}</h2>
                    <p className="font-mono text-[11px] text-[#AAB6C6]">
                      Attempt #{a.attempt_number} • {formatDisplayDateTime(a.submitted_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusPill variant={a.passed ? "success" : "error"}>
                    {a.score_percent}% {a.passed ? "PASSED" : "RETRY"}
                  </StatusPill>
                  {a.xp_awarded > 0 && (
                    <span className="font-mono text-xs text-[#41D9FF]">+{a.xp_awarded} XP</span>
                  )}
                  <ArrowRight className="h-4 w-4 text-[#AAB6C6]" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AuthenticatedShell>
  );
}
