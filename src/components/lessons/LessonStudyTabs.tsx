"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Save,
  CheckCircle2,
  BookOpen,
  FileText,
  ListChecks,
  Sparkles,
  Wrench,
  HelpCircle,
  Quote,
  Compass,
  Eye,
  EyeOff,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";
import { parseLessonTranscript } from "@/lib/lessons/parseTranscript";

interface LessonSidebarProps {
  lessonId: string;
  initialNote: string;
  summary: string;
  objectives: string[];
  keyPoints: string[];
  definitions: Array<{ term: string; definition: string }>;
  transcript: string;
  estimatedMinutes: number;
  externalLessonId?: string | null;
  approvalStatus: string;
  approvalBadgeText: string;
  sourceDocuments?: string | null;
  videoRequirement?: string | null;
  courseQuizSlug?: string | null;
  requireVideo: boolean;
  isCompleted: boolean;
}

type StudyTabId =
  | "overview"
  | "explanation"
  | "example"
  | "keypoints"
  | "check"
  | "sources"
  | "notes";

export function LessonStudyTabs({
  lessonId,
  initialNote,
  summary,
  objectives,
  keyPoints,
  definitions,
  transcript,
  estimatedMinutes,
  externalLessonId,
  approvalStatus,
  approvalBadgeText,
  sourceDocuments,
  videoRequirement,
  courseQuizSlug,
  requireVideo,
  isCompleted,
}: LessonSidebarProps) {
  const [tab, setTab] = useState<StudyTabId>("overview");
  const [note, setNote] = useState(initialNote);
  const [savedState, setSavedState] = useState<"idle" | "saving" | "saved">("idle");
  const [completed, setCompleted] = useState(isCompleted);
  const [completeMsg, setCompleteMsg] = useState<string | null>(null);
  const [revealCheckAnswer, setRevealCheckAnswer] = useState(false);
  const [showRawTranscript, setShowRawTranscript] = useState(false);

  const parsed = useMemo(() => parseLessonTranscript(transcript), [transcript]);

  const effectiveSources = useMemo(() => {
    const raw = (sourceDocuments || parsed.sources || "").trim();
    if (!raw) return [];
    return raw
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
  }, [sourceDocuments, parsed.sources]);

  // Offline-friendly localStorage sync for personal lesson notes
  useEffect(() => {
    const key = `epack_lesson_note_${lessonId}`;
    const local = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
    if (local && !initialNote) {
      setNote(local);
    }
  }, [lessonId, initialNote]);

  async function saveNotes() {
    setSavedState("saving");
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`epack_lesson_note_${lessonId}`, note);
    }
    const res = await fetch(`/api/lessons/${lessonId}/notes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: note }),
    });
    if (res.ok) {
      setSavedState("saved");
      setTimeout(() => setSavedState("idle"), 2000);
    } else {
      setSavedState("idle");
    }
  }

  async function markLessonComplete() {
    setCompleteMsg(null);
    const res = await fetch(`/api/lessons/${lessonId}/complete`, {
      method: "POST",
    });
    const data = await res.json();
    if (!res.ok) {
      setCompleteMsg(data.error || "Unable to complete lesson yet.");
      return;
    }
    setCompleted(true);
    setCompleteMsg(
      data.xpAwarded > 0
        ? `Lesson completed! +${data.xpAwarded} XP awarded.`
        : "Lesson marked completed."
    );
  }

  const tabs: Array<{ id: StudyTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: "overview", label: "Overview & Objectives", icon: Compass },
    { id: "explanation", label: "Detailed & Technical Explanation", icon: BookOpen },
    { id: "example", label: "Practical Workplace Example", icon: Wrench },
    { id: "keypoints", label: "Key Points & Glossary", icon: ListChecks },
    { id: "check", label: "Knowledge Check", icon: HelpCircle },
    { id: "sources", label: "Source Citations", icon: Quote },
    { id: "notes", label: "My Notes", icon: FileText },
  ];

  return (
    <div className="space-y-4">
      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="flex flex-wrap border-b border-white/10 bg-[#101827] text-xs font-medium">
          {tabs.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-3 border-b-2 transition-colors ${
                  tab === t.id
                    ? "border-[#41D9FF] text-[#41D9FF] bg-[#141F30]/75"
                    : "border-transparent text-[#AAB6C6] hover:text-white hover:bg-white/[0.02]"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-5 sm:p-6">
          {/* 1. OVERVIEW & OBJECTIVES */}
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                    Lesson Overview
                  </h3>
                  <span className="font-mono text-[10px] text-[#AAB6C6]">
                    {externalLessonId ? `${externalLessonId} • ` : ""}~{estimatedMinutes} min study
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                  {parsed.introduction || summary}
                </p>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                  Learning Objectives
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {objectives.map((o) => (
                    <li
                      key={o}
                      className="rounded-xl border border-white/[0.07] bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#F5F7FA] flex items-start gap-2.5"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#41D9FF] mt-0.5" />
                      <span className="leading-relaxed">{o}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {videoRequirement && (
                <div className="rounded-xl border border-[#246BFD]/30 bg-[#246BFD]/[0.08] p-3.5 text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#41D9FF]">
                    Planned EPACK Video Asset Specification
                  </p>
                  <p className="text-[#AAB6C6] mt-1">{videoRequirement}</p>
                </div>
              )}
            </div>
          )}

          {/* 2. DETAILED & TECHNICAL EXPLANATION */}
          {tab === "explanation" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-4 sm:p-5 space-y-2">
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                  Detailed Explanation
                </h3>
                <p className="text-xs sm:text-sm text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                  {parsed.detailedExplanation ||
                    "Detailed explanation content will appear here once approved by EPACK Training Administration."}
                </p>
              </div>

              {parsed.technicalExplanation && (
                <div className="rounded-xl border border-[#246BFD]/35 bg-[#101A2D] p-4 sm:p-5 space-y-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                    Technical Explanation
                  </h3>
                  <p className="text-xs sm:text-sm text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                    {parsed.technicalExplanation}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 3. PRACTICAL WORKPLACE EXAMPLE */}
          {tab === "example" && (
            <div className="rounded-xl border border-[#25C481]/30 bg-[#25C481]/[0.06] p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-[#25C481]" />
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#25C481]">
                  Practical Workplace Example
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-[#F5F7FA] leading-relaxed whitespace-pre-line">
                {parsed.practicalExample ||
                  "Workplace scenario examples will be loaded from approved EPACK departmental procedures."}
              </p>
            </div>
          )}

          {/* 4. KEY POINTS & GLOSSARY */}
          {tab === "keypoints" && (
            <div className="space-y-5">
              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                  Key Learning Points
                </h3>
                <ul className="mt-2.5 space-y-2">
                  {keyPoints.map((kp) => (
                    <li
                      key={kp}
                      className="rounded-xl border border-white/[0.07] bg-[#0B1220] p-3.5 text-xs text-[#F5F7FA] leading-relaxed"
                    >
                      {kp}
                    </li>
                  ))}
                </ul>
              </div>

              {definitions.length > 0 && (
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                    Glossary Terms &amp; Definitions
                  </h3>
                  <div className="mt-2.5 grid sm:grid-cols-2 gap-2.5">
                    {definitions.map((d) => (
                      <div
                        key={d.term}
                        className="rounded-xl border border-white/[0.07] bg-[#0B1220] p-3.5"
                      >
                        <p className="text-xs font-semibold text-[#41D9FF]">{d.term}</p>
                        <p className="text-[11px] text-[#AAB6C6] mt-1 leading-relaxed">
                          {d.definition}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 5. KNOWLEDGE CHECK */}
          {tab === "check" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#41D9FF]/30 bg-[#0B1220] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                    Lesson Self-Check Question
                  </h3>
                  <span className="font-mono text-[10px] text-[#AAB6C6]">UNGRADED PRACTICE</span>
                </div>
                <p className="text-sm font-semibold text-[#F5F7FA] leading-relaxed">
                  {parsed.knowledgeCheck.question ||
                    "Review the lesson learning objectives and continue to the course level assessment."}
                </p>

                {parsed.knowledgeCheck.answer && (
                  <div className="space-y-3">
                    <button
                      type="button"
                      onClick={() => setRevealCheckAnswer((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#41D9FF]/40 bg-[#141F30] px-4 py-2 text-xs font-semibold text-[#41D9FF] hover:bg-[#1B2B44]"
                    >
                      {revealCheckAnswer ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" /> Hide Verified Answer
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" /> Reveal Verified Answer
                        </>
                      )}
                    </button>

                    {revealCheckAnswer && (
                      <div className="rounded-xl border border-[#25C481]/35 bg-[#25C481]/10 p-4 text-xs text-[#F5F7FA] leading-relaxed">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#25C481] block mb-1">
                          Verified Answer
                        </span>
                        {parsed.knowledgeCheck.answer}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {courseQuizSlug && (
                <div className="rounded-xl border border-white/10 bg-[#101827] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#F5F7FA]">
                      Ready for the Level Competency Assessment?
                    </p>
                    <p className="text-[11px] text-[#AAB6C6] mt-0.5">
                      Server-graded assessment covering all lessons in this level.
                    </p>
                  </div>
                  <Link
                    href={`/quizzes/${courseQuizSlug}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C5CE5] shrink-0"
                  >
                    Open Level Assessment <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* 6. SOURCE CITATIONS */}
          {tab === "sources" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/[0.08] p-4 flex items-start gap-2.5 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFB547] mt-0.5" />
                <div>
                  <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">
                    Governance &amp; Approval Status ({approvalStatus})
                  </p>
                  <p className="text-[#F5F7FA] font-semibold mt-0.5">{approvalBadgeText}</p>
                </div>
              </div>

              <div>
                <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
                  Authoritative Source Citations
                </h3>
                {effectiveSources.length > 0 ? (
                  <ul className="mt-2.5 space-y-2">
                    {effectiveSources.map((src) => (
                      <li
                        key={src}
                        className="rounded-xl border border-white/[0.08] bg-[#0B1220] px-3.5 py-2.5 font-mono text-xs text-[#AAB6C6]"
                      >
                        {src}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-[#AAB6C6]">
                    Source documentation pending administrator citation upload.
                  </p>
                )}
              </div>

              <div className="pt-2 border-t border-white/[0.07]">
                <button
                  type="button"
                  onClick={() => setShowRawTranscript((v) => !v)}
                  className="text-xs font-mono text-[#41D9FF] hover:underline"
                >
                  {showRawTranscript ? "Hide Full Lesson Transcript" : "View Full Lesson Transcript"}
                </button>
                {showRawTranscript && (
                  <div className="mt-3 rounded-xl border border-white/[0.07] bg-[#0B1220] p-4 text-xs text-[#AAB6C6] leading-relaxed whitespace-pre-line">
                    {parsed.rawTranscript}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. MY NOTES */}
          {tab === "notes" && (
            <div className="space-y-3">
              <p className="text-xs text-[#AAB6C6]">
                Personal notes sync securely to your academy account and cache locally for offline
                reference.
              </p>
              <textarea
                rows={7}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Write down key EPS concepts, questions for your trainer, or study reminders..."
                className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3.5 text-xs text-[#F5F7FA] placeholder-[#AAB6C6]/50 focus:border-[#41D9FF] focus:outline-none"
              />
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-[#25C481]">
                  {savedState === "saved" ? "Saved to account & offline cache." : ""}
                </span>
                <button
                  type="button"
                  onClick={saveNotes}
                  disabled={savedState === "saving"}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savedState === "saving" ? "Saving..." : "Save Notes"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Explicit completion trigger for non-video lessons */}
      {!requireVideo && (
        <div className="panel-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#F5F7FA] flex items-center gap-1.5">
              <Sparkles className="h-4 w-4 text-[#41D9FF]" />
              {completed ? "Lesson Completed" : "Ready to Complete This Module Step?"}
            </p>
            {completeMsg && <p className="text-xs text-[#25C481] mt-1">{completeMsg}</p>}
          </div>
          <button
            type="button"
            onClick={markLessonComplete}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold ${
              completed
                ? "border border-[#25C481]/40 bg-[#25C481]/15 text-[#25C481]"
                : "bg-[#25C481] text-[#070B12] hover:bg-[#20B073]"
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {completed ? "Completed" : "Mark Lesson Complete"}
          </button>
        </div>
      )}
    </div>
  );
}
