"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Timer,
  Flag,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
} from "lucide-react";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

export interface QuizQuestionDTO {
  id: string;
  question_type: string;
  prompt: string;
  scenario_context: string | null;
  image_asset_key: string | null;
  difficulty: string;
  points: number;
  matchChoices?: string[];
  options: Array<{
    id: string;
    option_key: string;
    label: string;
    match_target: string | null;
  }>;
}

export interface QuizDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  passing_score: number;
  max_attempts: number;
  attemptsUsed: number;
  time_limit_seconds: number | null;
  feedback_mode: string;
  questions: QuizQuestionDTO[];
}

export function QuizPlayer({ quiz }: { quiz: QuizDTO }) {
  const router = useRouter();
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [reviewMode, setReviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(quiz.time_limit_seconds);
  const [startedAt, setStartedAt] = useState(0);

  useEffect(() => {
    setStartedAt(Date.now());
    // Initialize ordering questions cleanly in client effect
    const initOrder: Record<string, unknown> = {};
    for (const q of quiz.questions) {
      if (q.question_type === "ordering") {
        initOrder[q.id] = [...q.options]
          .map((o) => o.label)
          .sort((a, b) => b.localeCompare(a));
      }
    }
    setAnswers((prev) => ({ ...initOrder, ...prev }));
  }, [quiz.questions]);

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s === null) return null;
        if (s <= 1) {
          clearInterval(t);
          handleSubmit();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const attemptsRemaining =
    quiz.max_attempts > 0 ? Math.max(0, quiz.max_attempts - quiz.attemptsUsed) : 99;

  if (attemptsRemaining === 0) {
    return (
      <div className="panel-surface rounded-2xl p-8 text-center space-y-3">
        <AlertCircle className="h-10 w-10 text-[#FFB547] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
          Maximum Assessment Attempts Reached
        </h2>
        <p className="text-xs text-[#AAB6C6]">
          You have used all {quiz.max_attempts} configured attempts. Review your previous results
          or request a trainer reset from Help & Support.
        </p>
      </div>
    );
  }

  const q = quiz.questions[currentIdx];

  function setAnswer(questionId: string, val: unknown) {
    setAnswers((prev) => ({ ...prev, [questionId]: val }));
  }

  function toggleMultiSelect(questionId: string, key: string) {
    const current = Array.isArray(answers[questionId])
      ? (answers[questionId] as string[])
      : [];
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    setAnswer(questionId, next);
  }

  async function handleSubmit() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    const dur = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
    try {
      const res = await fetch(`/api/quizzes/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, durationSeconds: dur }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to submit assessment.");
        setSubmitting(false);
        return;
      }
      router.push(`/results/${data.attemptId}`);
      router.refresh();
    } catch {
      setError("Network error submitting quiz.");
      setSubmitting(false);
    }
  }

  const answeredCount = quiz.questions.filter((item) => {
    const a = answers[item.id];
    if (a === undefined || a === null || a === "") return false;
    if (Array.isArray(a)) return a.length > 0;
    if (typeof a === "object") return Object.keys(a).length > 0;
    return true;
  }).length;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      {/* Main Question Panel */}
      <div className="lg:col-span-8 space-y-5">
        {error && (
          <div className="rounded-xl border border-[#FF5D68]/40 bg-[#FF5D68]/10 p-3.5 text-xs text-[#FF5D68]">
            {error}
          </div>
        )}

        {reviewMode ? (
          <div className="panel-surface rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
              Review Answers Before Submission
            </h2>
            <p className="text-xs text-[#AAB6C6]">
              Answered {answeredCount} of {quiz.questions.length} questions. Click any question to
              edit before final server grading.
            </p>
            <div className="space-y-2">
              {quiz.questions.map((item, idx) => {
                const hasAns = answers[item.id] !== undefined && answers[item.id] !== "";
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setCurrentIdx(idx);
                      setReviewMode(false);
                    }}
                    className="w-full flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-left text-xs hover:border-[#41D9FF]/45"
                  >
                    <span className="truncate pr-3 text-[#F5F7FA]">
                      Q{idx + 1}. {item.prompt}
                    </span>
                    <span
                      className={`font-mono text-[10px] shrink-0 ${
                        hasAns ? "text-[#25C481]" : "text-[#FFB547]"
                      }`}
                    >
                      {hasAns ? "ANSWERED" : "UNANSWERED"}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setReviewMode(false)}
                className="rounded-xl border border-white/10 px-4 py-2.5 text-xs text-[#AAB6C6]"
              >
                Back to Questions
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="inline-flex items-center gap-2 rounded-xl bg-[#25C481] px-6 py-2.5 text-xs font-bold text-[#070B12] hover:bg-[#20B073] disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? "Grading Assessment..." : "Submit Final Assessment"}
              </button>
            </div>
          </div>
        ) : (
          q && (
            <div className="panel-surface rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-[#41D9FF]">
                    QUESTION {currentIdx + 1} / {quiz.questions.length}
                  </span>
                  <span className="rounded bg-[#101827] border border-white/10 px-2 py-0.5 font-mono text-[10px] uppercase text-[#AAB6C6]">
                    {q.question_type.replace("_", " ")} • {q.points} pts
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setFlagged((prev) =>
                      prev.includes(q.id) ? prev.filter((f) => f !== q.id) : [...prev, q.id]
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] ${
                    flagged.includes(q.id)
                      ? "border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]"
                      : "border-white/10 text-[#AAB6C6]"
                  }`}
                >
                  <Flag className="h-3 w-3" /> {flagged.includes(q.id) ? "Flagged" : "Flag"}
                </button>
              </div>

              {q.scenario_context && (
                <div className="rounded-xl border border-[#41D9FF]/25 bg-[#0B1220] p-4 text-xs text-[#AAB6C6] leading-relaxed">
                  <p className="font-mono text-[10px] text-[#41D9FF] mb-1">WORKPLACE SCENARIO</p>
                  {q.scenario_context}
                </div>
              )}

              {q.image_asset_key && (
                <div className="max-w-md">
                  <EpsVisualCard assetKey={q.image_asset_key} showCaption={false} />
                </div>
              )}

              <h2 className="font-display text-lg font-bold text-[#F5F7FA] leading-snug">
                {q.prompt}
              </h2>

              {/* Single choice: mcq, true_false, image_based, scenario */}
              {["mcq", "true_false", "image_based", "scenario"].includes(q.question_type) && (
                <div className="space-y-2.5">
                  {q.options.map((opt) => {
                    const selected = answers[q.id] === opt.option_key;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnswer(q.id, opt.option_key)}
                        className={`w-full text-left rounded-xl border p-4 text-xs transition-all flex items-center gap-3 ${
                          selected
                            ? "border-[#41D9FF] bg-[#246BFD]/20 text-white"
                            : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:border-[#41D9FF]/40 hover:text-white"
                        }`}
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/15 font-mono text-[10px] font-bold">
                          {opt.option_key}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Multi Select */}
              {q.question_type === "multi_select" && (
                <div className="space-y-2.5">
                  <p className="text-[11px] text-[#41D9FF]">Select all options that apply:</p>
                  {q.options.map((opt) => {
                    const arr = Array.isArray(answers[q.id]) ? (answers[q.id] as string[]) : [];
                    const checked = arr.includes(opt.option_key);
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => toggleMultiSelect(q.id, opt.option_key)}
                        className={`w-full text-left rounded-xl border p-4 text-xs flex items-center gap-3 ${
                          checked
                            ? "border-[#41D9FF] bg-[#246BFD]/20 text-white"
                            : "border-white/10 bg-[#0B1220] text-[#AAB6C6]"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded border text-[10px] ${
                            checked ? "border-[#41D9FF] bg-[#41D9FF] text-[#070B12]" : "border-white/25"
                          }`}
                        >
                          {checked ? "✓" : ""}
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Fill in the blank */}
              {q.question_type === "fill_blank" && (
                <div>
                  <input
                    type="text"
                    value={typeof answers[q.id] === "string" ? (answers[q.id] as string) : ""}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder="Type your answer here..."
                    className="w-full rounded-xl border border-white/15 bg-[#070B12] px-4 py-3 text-sm text-[#F5F7FA] focus:border-[#41D9FF] focus:outline-none"
                  />
                </div>
              )}

              {/* Matching */}
              {q.question_type === "matching" && (
                <div className="space-y-3">
                  {q.options.map((opt) => {
                    const map =
                      answers[q.id] && typeof answers[q.id] === "object"
                        ? (answers[q.id] as Record<string, string>)
                        : {};
                    const targets =
                      q.matchChoices && q.matchChoices.length > 0
                        ? q.matchChoices
                        : q.options.map((o) => o.match_target || "").filter(Boolean);
                    return (
                      <div
                        key={opt.id}
                        className="grid sm:grid-cols-2 gap-3 items-center rounded-xl border border-white/10 bg-[#0B1220] p-3.5"
                      >
                        <span className="text-xs font-semibold text-[#F5F7FA]">{opt.label}</span>
                        <select
                          value={map[opt.option_key] || ""}
                          onChange={(e) =>
                            setAnswer(q.id, { ...map, [opt.option_key]: e.target.value })
                          }
                          className="rounded-lg border border-white/15 bg-[#141F30] px-3 py-2 text-xs text-[#F5F7FA]"
                        >
                          <option value="">Select match...</option>
                          {targets.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Ordering */}
              {q.question_type === "ordering" && (
                <div className="space-y-2">
                  {(Array.isArray(answers[q.id])
                    ? (answers[q.id] as string[])
                    : q.options.map((o) => o.label)
                  ).map((label, idx, arr) => (
                    <div
                      key={label}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] px-4 py-3 text-xs"
                    >
                      <span className="text-[#F5F7FA]">
                        <strong className="font-mono text-[#41D9FF] mr-2">{idx + 1}.</strong>
                        {label}
                      </span>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            const copy = [...arr];
                            [copy[idx], copy[idx - 1]] = [copy[idx - 1], copy[idx]];
                            setAnswer(q.id, copy);
                          }}
                          className="rounded border border-white/10 bg-[#141F30] p-1 text-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === arr.length - 1}
                          onClick={() => {
                            const copy = [...arr];
                            [copy[idx], copy[idx + 1]] = [copy[idx + 1], copy[idx]];
                            setAnswer(q.id, copy);
                          }}
                          className="rounded border border-white/10 bg-[#141F30] p-1 text-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-white/[0.08]">
                <button
                  type="button"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-xs text-[#AAB6C6] hover:text-white disabled:opacity-30"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous
                </button>
                <div className="flex gap-2">
                  {currentIdx < quiz.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => i + 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-5 py-2 text-xs font-semibold text-white"
                    >
                      Next Question <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReviewMode(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#25C481] px-5 py-2 text-xs font-bold text-[#070B12]"
                    >
                      Review & Submit
                    </button>
                  )}
                </div>
              </div>
            </div>
          )
        )}
      </div>

      {/* Right Navigator Rail */}
      <div className="lg:col-span-4 panel-surface rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-[#F5F7FA]">Assessment Status</span>
          {secondsLeft !== null ? (
            <span
              className={`font-mono text-xs font-bold inline-flex items-center gap-1 ${
                secondsLeft <= 60 ? "text-[#FF5D68]" : "text-[#41D9FF]"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, "0")}
            </span>
          ) : (
            <span className="rounded-full border border-[#25C481]/35 bg-[#25C481]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#25C481]">
              UNTIMED
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
          <div className="rounded-lg bg-[#0B1220] p-2.5 border border-white/[0.06]">
            <p className="text-[#AAB6C6]">Passing</p>
            <p className="text-sm font-bold text-[#25C481]">{quiz.passing_score}%</p>
          </div>
          <div className="rounded-lg bg-[#0B1220] p-2.5 border border-white/[0.06]">
            <p className="text-[#AAB6C6]">Attempts Left</p>
            <p className="text-sm font-bold text-[#41D9FF]">{attemptsRemaining}</p>
          </div>
        </div>

        <div>
          <p className="text-[11px] text-[#AAB6C6] mb-2">
            Question Navigator ({answeredCount}/{quiz.questions.length} answered)
          </p>
          <div className="grid grid-cols-5 gap-2">
            {quiz.questions.map((item, idx) => {
              const answered = answers[item.id] !== undefined && answers[item.id] !== "";
              const isFlagged = flagged.includes(item.id);
              const isCurrent = idx === currentIdx && !reviewMode;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setCurrentIdx(idx);
                    setReviewMode(false);
                  }}
                  className={`h-9 rounded-lg border font-mono text-xs font-bold transition-colors ${
                    isCurrent
                      ? "border-[#41D9FF] bg-[#246BFD] text-white"
                      : isFlagged
                        ? "border-[#FFB547] bg-[#FFB547]/15 text-[#FFB547]"
                        : answered
                          ? "border-[#25C481]/45 bg-[#25C481]/15 text-[#25C481]"
                          : "border-white/10 bg-[#0B1220] text-[#AAB6C6]"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setReviewMode(true)}
          className="w-full rounded-xl border border-[#41D9FF]/40 bg-[#101827] py-2.5 text-xs font-semibold text-[#41D9FF] hover:bg-[#141F30]"
        >
          Review All Answers
        </button>
      </div>
    </div>
  );
}
