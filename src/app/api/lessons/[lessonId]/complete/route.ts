import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso, safeJsonParse } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { awardXp, recalculateCourseProgress, unlockBadge } from "@/lib/gamification";

export const runtime = "nodejs";

/**
 * Completes non-video lessons (reading/interactive/simulation) or verifies video completion first.
 */
export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { lessonId } = await context.params;
  const lesson = dbGet<{
    id: string;
    course_id: string;
    title: string;
    xp_reward: number;
    completion_criteria_json: string;
  }>(
    `SELECT id, course_id, title, xp_reward, completion_criteria_json FROM lessons WHERE id = ?`,
    [lessonId]
  );

  if (!lesson) {
    return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  }

  const criteria = safeJsonParse<{ require_video?: boolean }>(
    lesson.completion_criteria_json,
    {}
  );

  // Enforce server-side video completion requirement if lesson requires video
  if (criteria.require_video) {
    const vid = dbGet<{ id: string }>(
      `SELECT id FROM videos WHERE lesson_id = ? LIMIT 1`,
      [lessonId]
    );
    if (vid) {
      const vp = dbGet<{ is_completed: number; watched_percent: number }>(
        `SELECT is_completed, watched_percent FROM video_progress WHERE user_id = ? AND video_id = ?`,
        [auth.user.userId, vid.id]
      );
      if (!vp || !vp.is_completed) {
        return NextResponse.json(
          {
            error: `Please watch the lesson video to meet the required completion threshold first (currently ${vp?.watched_percent ?? 0}%).`,
          },
          { status: 400 }
        );
      }
    }
  }

  const course = dbGet<{ version: number }>(
    `SELECT version FROM courses WHERE id = ?`,
    [lesson.course_id]
  );
  const now = nowIso();

  const existing = dbGet<{ id: string; status: string }>(
    `SELECT id, status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
    [auth.user.userId, lessonId]
  );

  if (existing) {
    dbRun(
      `UPDATE lesson_progress SET status = 'completed', completed_at = COALESCE(completed_at, ?), updated_at = ? WHERE id = ?`,
      [now, now, existing.id]
    );
  } else {
    dbRun(
      `INSERT INTO lesson_progress (id, user_id, lesson_id, course_id, course_version, status, completed_at, time_spent_seconds, updated_at)
       VALUES (?, ?, ?, ?, ?, 'completed', ?, 60, ?)`,
      [newId("lprg"), auth.user.userId, lessonId, lesson.course_id, course?.version ?? 1, now, now]
    );
  }

  const xp = awardXp({
    userId: auth.user.userId,
    amount: lesson.xp_reward || 50,
    sourceType: "lesson_complete",
    sourceId: lessonId,
    description: `Completed Lesson: ${lesson.title}`,
    idempotencyKey: `lesson_complete:${auth.user.userId}:${lessonId}:v${course?.version ?? 1}`,
  });

  unlockBadge(auth.user.userId, "first_step");
  const progress = recalculateCourseProgress(auth.user.userId, lesson.course_id);

  return NextResponse.json({
    ok: true,
    xpAwarded: xp.amount,
    totalXp: xp.totalXp,
    courseProgress: progress,
  });
}
