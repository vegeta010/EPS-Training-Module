import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Puzzle,
  Gamepad2,
  AlertTriangle,
  ShieldAlert,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet, safeJsonParse } from "@/lib/db";
import masterSeed from "@/lib/db/epack_antigravity_seed_data.json";
import { parseLessonTranscript } from "@/lib/lessons/parseTranscript";
import { EPACK_VIDEO_BY_ID } from "@/lib/videos/series-catalog";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { GovernanceBadge } from "@/components/ui/Primitives";
import { LessonVideoSection } from "@/components/video/LessonVideoSection";
import { LessonStudyTabs } from "@/components/lessons/LessonStudyTabs";
import { Level02GradeReference } from "@/components/lessons/Level02GradeReference";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

export default async function LessonPlayerPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { lessonId } = await params;

  const lesson = dbGet<{
    id: string;
    course_id: string;
    title: string;
    summary: string;
    learning_objectives_json: string;
    key_points_json: string;
    definitions_json: string;
    transcript: string;
    visual_asset_keys_json: string;
    sequence_order: number;
    completion_criteria_json: string;
    xp_reward: number;
    estimated_minutes: number;
    approval_status: string;
    course_title: string;
    course_slug: string;
    level_number: number;
  }>(
    `SELECT l.*, c.title as course_title, c.slug as course_slug, c.level_number
     FROM lessons l
     JOIN courses c ON c.id = l.course_id
     WHERE l.id = ?`,
    [lessonId]
  );

  if (!lesson) notFound();

  const videoRows = dbAll<{
    id: string;
    title: string;
    description: string;
    duration_seconds: number;
    subtitle_vtt_path: string | null;
    min_watch_percent: number;
  }>(
    `SELECT id, title, description, duration_seconds, subtitle_vtt_path, min_watch_percent
     FROM videos WHERE lesson_id = ? ORDER BY id ASC`,
    [lessonId]
  );

  const videoProgressRows =
    videoRows.length > 0
      ? dbAll<{
          video_id: string;
          last_position_seconds: number;
          watched_percent: number;
          is_completed: number;
        }>(
          `SELECT video_id, last_position_seconds, watched_percent, is_completed
           FROM video_progress WHERE user_id = ? AND lesson_id = ?`,
          [user.userId, lessonId]
        )
      : [];

  const progressByVideoId = new Map(videoProgressRows.map((p) => [p.video_id, p]));
  const lessonVideos = videoRows.map((v) => {
    const vp = progressByVideoId.get(v.id);
    const meta = EPACK_VIDEO_BY_ID.get(v.id);
    return {
      id: v.id,
      title: v.title,
      description: v.description,
      durationSeconds: v.duration_seconds,
      hasSubtitles: Boolean(v.subtitle_vtt_path),
      requiredPercent: v.min_watch_percent || 70,
      initialPosition: vp?.last_position_seconds ?? 0,
      initialWatchedPercent: vp?.watched_percent ?? 0,
      initialCompleted: Boolean(vp?.is_completed),
      keyTakeaway: meta?.keyTakeaway ?? null,
      approvalNote: meta?.approvalNote ?? null,
    };
  });

  const lessonProgress = dbGet<{ status: string }>(
    `SELECT status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
    [user.userId, lessonId]
  );

  const noteRow = dbGet<{ content: string }>(
    `SELECT content FROM lesson_notes WHERE user_id = ? AND lesson_id = ?`,
    [user.userId, lessonId]
  );

  const siblingLessons = dbAll<{ id: string; title: string; sequence_order: number }>(
    `SELECT id, title, sequence_order FROM lessons WHERE course_id = ? AND is_published = 1 ORDER BY sequence_order ASC`,
    [lesson.course_id]
  );
  const currentIdx = siblingLessons.findIndex((s) => s.id === lesson.id);
  const prevLesson = currentIdx > 0 ? siblingLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < siblingLessons.length - 1
      ? siblingLessons[currentIdx + 1]
      : null;

  const linkedActivities = dbAll<{
    slug: string;
    title: string;
    activity_type: string;
    xp_reward: number;
  }>(`SELECT slug, title, activity_type, xp_reward FROM activities WHERE lesson_id = ?`, [
    lesson.id,
  ]);

  const courseQuiz = dbGet<{ slug: string }>(
    `SELECT slug FROM quizzes WHERE course_id = ? ORDER BY is_final_assessment DESC, created_at ASC LIMIT 1`,
    [lesson.course_id]
  );

  const criteria = safeJsonParse<{
    require_video?: boolean;
    next_activity_slug?: string | null;
    approval_badge_text?: string;
    source_documents?: string;
    video_requirement?: string;
    external_lesson_id?: string;
  }>(lesson.completion_criteria_json, {});

  const seedLessonMeta = masterSeed.lessons.find((l) => l.id === lesson.id);
  const parsedTranscript = parseLessonTranscript(lesson.transcript);

  const approvalBadgeText =
    lesson.approval_status === "approved"
      ? "EPACK APPROVED CURRICULUM"
      : criteria.approval_badge_text ||
        seedLessonMeta?.approval_badge_text ||
        parsedTranscript.approvalBadgeText ||
        (lesson.course_id === "crs_lvl_07"
          ? "PENDING EPACK EHS APPROVAL – DO NOT PUBLISH AS OFFICIAL SAFETY SOP"
          : lesson.course_id === "crs_lvl_06"
            ? "INCOMPLETE – PENDING EPACK QC SOP"
            : "PENDING EPACK TECHNICAL REVIEW");

  const sourceDocuments =
    criteria.source_documents || seedLessonMeta?.source_documents || parsedTranscript.sources || null;
  const videoRequirement = criteria.video_requirement || seedLessonMeta?.video_requirement || null;
  const externalLessonId = criteria.external_lesson_id || seedLessonMeta?.external_lesson_id || null;

  const objectives = safeJsonParse<string[]>(lesson.learning_objectives_json, []);
  const keyPoints = safeJsonParse<string[]>(lesson.key_points_json, []);
  const definitions = safeJsonParse<Array<{ term: string; definition: string }>>(
    lesson.definitions_json,
    []
  );
  const visuals = safeJsonParse<string[]>(lesson.visual_asset_keys_json, []);

  const isLevel02 = lesson.course_id === "crs_lvl_02" || lesson.level_number === 2;
  const isLevel07Ehs = lesson.course_id === "crs_lvl_07" || lesson.level_number === 7;

  return (
    <AuthenticatedShell currentLessonId={lesson.id}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/courses/${lesson.course_slug}`}
            className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C6] hover:text-[#41D9FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to {lesson.course_title}
          </Link>
          <GovernanceBadge status={lesson.approval_status} />
        </div>

        {/* Amber Governance Status Banner (Mandatory on all non-approved lessons) */}
        {lesson.approval_status !== "approved" && (
          <div className="rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/[0.09] px-4 py-3.5 flex items-start gap-3 text-xs">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#FFB547] mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono font-bold uppercase tracking-wider text-[#FFB547]">
                {approvalBadgeText}
              </p>
              <p className="text-[#AAB6C6] leading-relaxed">
                This lesson is currently in{" "}
                <span className="font-mono text-[#F5F7FA]">{lesson.approval_status}</span> status
                pending formal EPACK technical sign-off in Admin Studio. Never treat draft or
                illustrative training content as an official plant SOP.
              </p>
            </div>
          </div>
        )}

        {/* Prominent Level 07 EHS Safety Disclaimer */}
        {isLevel07Ehs && (
          <div className="rounded-xl border border-[#FF5D68]/45 bg-[#FF5D68]/[0.09] px-4 py-4 flex items-start gap-3 text-xs">
            <ShieldAlert className="h-5 w-5 shrink-0 text-[#FF5D68] mt-0.5" />
            <div className="space-y-1">
              <p className="font-mono font-bold uppercase tracking-wider text-[#FF5D68]">
                MANDATORY EHS SAFETY DISCLAIMER — AWARENESS ONLY (UNTIMED)
              </p>
              <p className="text-[#F5F7FA] leading-relaxed">
                Digital training is awareness-only and never replaces practical site EHS induction,
                LOTO permits, permit-to-work (PTW) controls, or approved EPACK site emergency
                procedures. Always verify official posted site SDS files, evacuation maps, and EHS
                instructions before performing any industrial task.
              </p>
            </div>
          </div>
        )}

        <div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#41D9FF]">
            <span>
              LEVEL {String(lesson.level_number).padStart(2, "0")} • +{lesson.xp_reward} XP
            </span>
            <span className="inline-flex items-center gap-1 text-[#AAB6C6]">
              <Clock className="h-3.5 w-3.5 text-[#41D9FF]" /> ~{lesson.estimated_minutes} min
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            {lesson.title}
          </h1>
          <p className="text-xs sm:text-sm text-[#AAB6C6] mt-1 leading-relaxed">{lesson.summary}</p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-6">
            {lessonVideos.length > 0 ? (
              <LessonVideoSection
                videos={lessonVideos}
                courseTitle={lesson.course_title}
                nextActivitySlug={criteria.next_activity_slug}
                nextLessonId={nextLesson?.id ?? null}
              />
            ) : (
              <div className="panel-surface rounded-2xl p-6 space-y-4">
                <div className="space-y-1">
                  <p className="font-mono text-xs text-[#FFB547]">
                    VIDEO SLOT READY — ADMINISTRATORS CAN UPLOAD APPROVED MP4 VIA ADMIN STUDIO
                  </p>
                  {videoRequirement && (
                    <p className="text-xs text-[#AAB6C6]">{videoRequirement}</p>
                  )}
                </div>
                {visuals.length > 0 && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    {visuals.slice(0, 2).map((v) => (
                      <EpsVisualCard key={v} assetKey={v} />
                    ))}
                  </div>
                )}
              </div>
            )}

            <LessonStudyTabs
              lessonId={lesson.id}
              initialNote={noteRow?.content ?? ""}
              summary={lesson.summary}
              objectives={objectives}
              keyPoints={keyPoints}
              definitions={definitions}
              transcript={lesson.transcript}
              estimatedMinutes={lesson.estimated_minutes}
              externalLessonId={externalLessonId}
              approvalStatus={lesson.approval_status}
              approvalBadgeText={approvalBadgeText}
              sourceDocuments={sourceDocuments}
              videoRequirement={videoRequirement}
              courseQuizSlug={courseQuiz?.slug ?? null}
              requireVideo={Boolean(lessonVideos.length > 0 && criteria.require_video)}
              isCompleted={lessonProgress?.status === "completed"}
            />

            {/* Level 02 Dedicated Verbatim EPACK Bead Grade & Density Reference */}
            {isLevel02 && (
              <Level02GradeReference
                tables={masterSeed.level02_verbatim_tables}
                reviewFlags={masterSeed.technical_review_flags}
              />
            )}

            {/* Previous / Next Navigation */}
            <div className="flex items-center justify-between gap-3 pt-2">
              {prevLesson ? (
                <Link
                  href={`/lessons/${prevLesson.id}`}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#141F30] px-4 py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/45"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous Lesson
                </Link>
              ) : (
                <div />
              )}

              {nextLesson ? (
                <Link
                  href={`/lessons/${nextLesson.id}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
                >
                  Next Lesson <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : (
                <Link
                  href={`/courses/${lesson.course_slug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#25C481] px-5 py-2.5 text-xs font-bold text-[#070B12]"
                >
                  Return to Course &amp; Assessment <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Right Rail: Paired Activities & Visual References */}
          <div className="lg:col-span-4 space-y-5">
            <div className="panel-surface rounded-2xl p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
                <Puzzle className="h-4 w-4 text-[#41D9FF]" /> Paired Interactive Activities
              </h2>
              {linkedActivities.map((act) => {
                const isGame = act.activity_type.startsWith("game_");
                return (
                  <Link
                    key={act.slug}
                    href={isGame ? `/games/${act.slug}` : `/activities/${act.slug}`}
                    className="block rounded-xl border border-white/10 bg-[#0B1220] p-3.5 hover:border-[#41D9FF]/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#F5F7FA]">{act.title}</span>
                      {isGame ? (
                        <Gamepad2 className="h-4 w-4 text-[#41D9FF] shrink-0" />
                      ) : (
                        <ArrowRight className="h-4 w-4 text-[#41D9FF] shrink-0" />
                      )}
                    </div>
                    <p className="font-mono text-[10px] text-[#41D9FF] mt-1">
                      +{act.xp_reward} XP Reward
                    </p>
                  </Link>
                );
              })}
              {linkedActivities.length === 0 && (
                <p className="text-xs text-[#AAB6C6]">
                  Explore the Activities Hub or Games Arcade to practice this topic.
                </p>
              )}
            </div>

            {visuals.length > 0 && (
              <div className="panel-surface rounded-2xl p-5 space-y-3">
                <h2 className="text-sm font-semibold text-[#F5F7FA]">
                  Visual Material References
                </h2>
                <div className="space-y-3">
                  {visuals.map((v) => (
                    <EpsVisualCard key={v} assetKey={v} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
