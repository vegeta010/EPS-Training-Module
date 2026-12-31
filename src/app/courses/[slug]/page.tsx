import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  PlayCircle,
  CheckCircle2,
  Lock,
  ArrowLeft,
  ArrowRight,
  Puzzle,
  ClipboardCheck,
  Clock,
  ShieldCheck,
  ShieldAlert,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet } from "@/lib/db";
import { getCurriculumBannerState, isCourseDemo } from "@/lib/governance";
import masterSeed from "@/lib/db/epack_antigravity_seed_data.json";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, GovernanceBadge, ProgressRing, StatusPill } from "@/components/ui/Primitives";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";
import { Level02GradeReference } from "@/components/lessons/Level02GradeReference";

export default async function CourseOverviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { slug } = await params;

  const course = dbGet<{
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    level_number: number;
    category: string;
    version: number;
    estimated_minutes: number;
    passing_score: number;
    thumbnail_key: string;
    approval_status: string;
  }>(`SELECT * FROM courses WHERE slug = ? AND is_archived = 0`, [slug]);

  if (!course) notFound();

  const enrolment = dbGet<{
    status: string;
    progress_percent: number;
  }>(
    `SELECT status, progress_percent FROM employee_enrolments WHERE user_id = ? AND course_id = ?`,
    [user.userId, course.id]
  );

  const isLocked =
    enrolment?.status === "locked" &&
    !["super_admin", "training_admin", "trainer"].includes(user.roleCode);

  const modules = dbAll<{
    id: string;
    title: string;
    description: string;
    sequence_order: number;
  }>(
    `SELECT id, title, description, sequence_order FROM modules WHERE course_id = ? ORDER BY sequence_order ASC`,
    [course.id]
  );

  const lessons = dbAll<{
    id: string;
    module_id: string;
    title: string;
    summary: string;
    lesson_type: string;
    estimated_minutes: number;
    xp_reward: number;
    progress_status: string | null;
  }>(
    `SELECT l.id, l.module_id, l.title, l.summary, l.lesson_type, l.estimated_minutes, l.xp_reward,
            lp.status as progress_status
     FROM lessons l
     LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
     WHERE l.course_id = ? AND l.is_published = 1
     ORDER BY l.sequence_order ASC`,
    [user.userId, course.id]
  );

  const activities = dbAll<{
    id: string;
    slug: string;
    title: string;
    activity_type: string;
    xp_reward: number;
    passed_count: number;
  }>(
    `SELECT a.id, a.slug, a.title, a.activity_type, a.xp_reward,
            (SELECT COUNT(*) FROM activity_attempts aa WHERE aa.activity_id = a.id AND aa.user_id = ? AND aa.passed = 1) as passed_count
     FROM activities a
     WHERE a.course_id = ?`,
    [user.userId, course.id]
  );

  const quizzes = dbAll<{
    id: string;
    slug: string;
    title: string;
    is_final_assessment: number;
    passing_score: number;
    best_score: number | null;
    passed_any: number;
  }>(
    `SELECT q.id, q.slug, q.title, q.is_final_assessment, q.passing_score,
            (SELECT MAX(score_percent) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ?) as best_score,
            (SELECT COUNT(*) FROM quiz_attempts qa WHERE qa.quiz_id = q.id AND qa.user_id = ? AND qa.passed = 1) as passed_any
     FROM quizzes q
     WHERE q.course_id = ?`,
    [user.userId, user.userId, course.id]
  );

  const firstLesson = lessons[0];
  const isLevel02 = course.id === "crs_lvl_02" || course.level_number === 2;
  const isLevel07Ehs = course.id === "crs_lvl_07" || course.level_number === 7;
  const banner = getCurriculumBannerState();
  const showCourseBanner = isCourseDemo(course.id);

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <Link
          href="/journey"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C6] hover:text-[#41D9FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Learning Journey
        </Link>

        <DemoBanner
          show={showCourseBanner}
          title={banner.title || "CURRICULUM REVIEW ACTIVE"}
          message={
            banner.message ||
            "This course is pending final EPACK technical approval in Admin Studio."
          }
        />

        {isLevel07Ehs && (
          <div className="rounded-xl border border-[#FF5D68]/45 bg-[#FF5D68]/[0.09] px-4 py-4 flex items-start gap-3 text-xs">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#FF5D68] mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono font-bold uppercase tracking-wider text-[#FF5D68]">
                MANDATORY EHS SAFETY DISCLAIMER — AWARENESS ONLY (UNTIMED)
              </p>
              <p className="text-[#F5F7FA] leading-relaxed">
                Digital training is awareness-only and never replaces practical site EHS induction,
                LOTO permits, or approved EPACK site emergency procedures. Level 07 assessments and
                safety games strictly omit countdown timers.
              </p>
            </div>
          </div>
        )}

        {/* Course Hero */}
        <div className="panel-surface rounded-2xl p-6 sm:p-8 grid lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill variant="cyan">
                LEVEL {String(course.level_number).padStart(2, "0")} • v{course.version}.0
              </StatusPill>
              <GovernanceBadge status={course.approval_status} />
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA]">
              {course.title}
            </h1>
            <p className="text-sm text-[#AAB6C6] leading-relaxed">{course.description}</p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#AAB6C6] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-[#41D9FF]" /> ~{course.estimated_minutes} minutes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#25C481]" /> Passing Score: {course.passing_score}%
              </span>
            </div>

            {isLocked ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/10 px-4 py-2.5 text-xs text-[#FFB547]">
                <Lock className="h-4 w-4" />
                This level is locked until you pass the previous level&apos;s assessment.
              </div>
            ) : firstLesson ? (
              <div className="pt-2">
                <Link
                  href={`/lessons/${firstLesson.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1C5CE5]"
                >
                  <PlayCircle className="h-4 w-4" />
                  Launch First Lesson
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-4 flex flex-col items-center gap-4">
            <EpsVisualCard assetKey={course.thumbnail_key} showCaption={false} className="w-full" />
            <ProgressRing
              percent={enrolment?.progress_percent ?? 0}
              size={84}
              stroke={7}
              label="Course"
            />
          </div>
        </div>

        {/* Level 02 Dedicated Verbatim EPACK Bead Grade & Density Reference */}
        {isLevel02 && (
          <Level02GradeReference
            tables={masterSeed.level02_verbatim_tables}
            reviewFlags={masterSeed.technical_review_flags}
          />
        )}

        {/* Modules & Lessons Sequence */}
        <div className="space-y-4">
          {modules.map((mod) => {
            const modLessons = lessons.filter((l) => l.module_id === mod.id);
            return (
              <div key={mod.id} className="panel-surface rounded-2xl p-6 space-y-4">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F5F7FA]">{mod.title}</h2>
                  <p className="text-xs text-[#AAB6C6] mt-0.5">{mod.description}</p>
                </div>

                <div className="space-y-2.5">
                  {modLessons.map((les, idx) => {
                    const done = les.progress_status === "completed";
                    return (
                      <div
                        key={les.id}
                        className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                              done
                                ? "bg-[#25C481]/20 text-[#25C481]"
                                : "bg-[#141F30] text-[#41D9FF]"
                            }`}
                          >
                            {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-[#F5F7FA]">{les.title}</h3>
                            <p className="text-xs text-[#AAB6C6] mt-0.5">{les.summary}</p>
                            <div className="mt-1.5 flex items-center gap-3 text-[11px] font-mono text-[#AAB6C6]">
                              <span>{les.lesson_type.toUpperCase()}</span>
                              <span>• {les.estimated_minutes} min</span>
                              <span className="text-[#41D9FF]">• +{les.xp_reward} XP</span>
                            </div>
                          </div>
                        </div>

                        {isLocked ? (
                          <span className="inline-flex items-center gap-1 text-xs text-[#AAB6C6]">
                            <Lock className="h-3.5 w-3.5" /> Locked
                          </span>
                        ) : (
                          <Link
                            href={`/lessons/${les.id}`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C5CE5] shrink-0"
                          >
                            {done ? "Review Lesson" : "Start Lesson"}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Linked Interactive Activities & Assessments */}
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="panel-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
              <Puzzle className="h-4 w-4 text-[#41D9FF]" /> Course Interactive Activities & Games
            </h2>
            <div className="space-y-2.5">
              {activities.map((a) => (
                <Link
                  key={a.id}
                  href={
                    a.activity_type.startsWith("game_")
                      ? `/games/${a.slug}`
                      : `/activities/${a.slug}`
                  }
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/45"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#F5F7FA]">{a.title}</p>
                    <p className="font-mono text-[10px] text-[#AAB6C6] mt-0.5">
                      +{a.xp_reward} XP • {a.passed_count > 0 ? "Completed" : "Interactive"}
                    </p>
                  </div>
                  {a.passed_count > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#25C481]" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-[#41D9FF]" />
                  )}
                </Link>
              ))}
              {activities.length === 0 && (
                <p className="text-xs text-[#AAB6C6]">
                  Activities for this level can be attached via Admin Studio → Quizzes & Activities.
                </p>
              )}
            </div>
          </div>

          <div className="panel-surface rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#41D9FF]" /> Course Quizzes & Assessments
            </h2>
            <div className="space-y-2.5">
              {quizzes.map((q) => (
                <Link
                  key={q.id}
                  href={`/quizzes/${q.slug}`}
                  className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/45"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-semibold text-[#F5F7FA]">{q.title}</p>
                      {q.is_final_assessment ? (
                        <StatusPill variant="cyan">Final</StatusPill>
                      ) : null}
                    </div>
                    <p className="font-mono text-[10px] text-[#AAB6C6] mt-0.5">
                      Pass: {q.passing_score}%
                      {q.best_score !== null ? ` • Best Score: ${q.best_score}%` : ""}
                    </p>
                  </div>
                  {q.passed_any > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#25C481]" />
                  ) : (
                    <ArrowRight className="h-4 w-4 text-[#41D9FF]" />
                  )}
                </Link>
              ))}
              {quizzes.length === 0 && (
                <p className="text-xs text-[#AAB6C6]">
                  Configure assessments for this course in Admin Studio → Quizzes & Activities.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
