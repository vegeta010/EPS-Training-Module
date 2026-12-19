import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso, safeJsonParse } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { awardXp, recalculateCourseProgress, unlockBadge } from "@/lib/gamification";

export const runtime = "nodejs";

const progressSchema = z.object({
  currentTime: z.number().min(0),
  duration: z.number().positive(),
  watchedSegment: z
    .tuple([z.number().min(0), z.number().min(0)])
    .optional(),
});

function mergeIntervals(intervals: Array<[number, number]>): Array<[number, number]> {
  if (intervals.length === 0) return [];
  const valid = intervals
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e) && e > s)
    .sort((a, b) => a[0] - b[0]);
  if (valid.length === 0) return [];

  const merged: Array<[number, number]> = [valid[0]];
  for (let i = 1; i < valid.length; i++) {
    const [s, e] = valid[i];
    const last = merged[merged.length - 1];
    if (s <= last[1] + 0.75) {
      last[1] = Math.max(last[1], e);
    } else {
      merged.push([s, e]);
    }
  }
  return merged;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id: videoId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = progressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid playback progress payload." }, { status: 400 });
  }

  const video = dbGet<{
    id: string;
    lesson_id: string | null;
    duration_seconds: number;
    min_watch_percent: number;
    require_uninterrupted: number;
  }>(
    `SELECT id, lesson_id, duration_seconds, min_watch_percent, require_uninterrupted
     FROM videos WHERE id = ?`,
    [videoId]
  );

  if (!video || !video.lesson_id) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const lesson = dbGet<{
    id: string;
    course_id: string;
    xp_reward: number;
    title: string;
  }>(`SELECT id, course_id, xp_reward, title FROM lessons WHERE id = ?`, [video.lesson_id]);

  if (!lesson) {
    return NextResponse.json({ error: "Associated lesson not found." }, { status: 404 });
  }

  const course = dbGet<{ version: number }>(
    `SELECT version FROM courses WHERE id = ?`,
    [lesson.course_id]
  );

  const existing = dbGet<{
    id: string;
    watched_segments_json: string;
    max_position_seconds: number;
    is_completed: number;
  }>(
    `SELECT id, watched_segments_json, max_position_seconds, is_completed
     FROM video_progress WHERE user_id = ? AND video_id = ?`,
    [auth.user.userId, videoId]
  );

  const prevSegments = safeJsonParse<Array<[number, number]>>(
    existing?.watched_segments_json,
    []
  );

  // Server-side guard: only accept realistic playback increments (<= 15s per report)
  // so skipping directly to 99% cannot forge watch completion.
  if (parsed.data.watchedSegment) {
    const [segStart, segEnd] = parsed.data.watchedSegment;
    const span = segEnd - segStart;
    if (span > 0 && span <= 15 && segEnd <= parsed.data.duration + 1) {
      prevSegments.push([segStart, segEnd]);
    }
  }

  const merged = mergeIntervals(prevSegments);
  const effectiveDuration = Math.max(parsed.data.duration, video.duration_seconds || 1);
  const totalWatchedSeconds = merged.reduce((acc, [s, e]) => acc + (e - s), 0);
  const watchedPercent = Math.min(
    100,
    Math.round((totalWatchedSeconds / effectiveDuration) * 100)
  );

  const requiredPercent = video.require_uninterrupted
    ? 95
    : Math.max(10, Math.min(100, video.min_watch_percent || 70));

  const nowCompleted = Boolean(existing?.is_completed) || watchedPercent >= requiredPercent;
  const newlyCompleted = !existing?.is_completed && nowCompleted;
  const now = nowIso();
  const maxPos = Math.max(existing?.max_position_seconds ?? 0, parsed.data.currentTime);

  if (existing) {
    dbRun(
      `UPDATE video_progress
       SET last_position_seconds = ?, max_position_seconds = ?,
           watched_segments_json = ?, watched_percent = ?,
           is_completed = ?, completed_at = CASE WHEN ? = 1 THEN COALESCE(completed_at, ?) ELSE completed_at END,
           updated_at = ?
       WHERE id = ?`,
      [
        parsed.data.currentTime,
        maxPos,
        JSON.stringify(merged),
        watchedPercent,
        nowCompleted ? 1 : 0,
        nowCompleted ? 1 : 0,
        now,
        now,
        existing.id,
      ]
    );
  } else {
    dbRun(
      `INSERT INTO video_progress (id, user_id, video_id, lesson_id, last_position_seconds, max_position_seconds, watched_segments_json, watched_percent, is_completed, completed_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("vprg"),
        auth.user.userId,
        videoId,
        lesson.id,
        parsed.data.currentTime,
        maxPos,
        JSON.stringify(merged),
        watchedPercent,
        nowCompleted ? 1 : 0,
        nowCompleted ? now : null,
        now,
      ]
    );
  }

  // Upsert lesson_progress
  const lp = dbGet<{ id: string; status: string }>(
    `SELECT id, status FROM lesson_progress WHERE user_id = ? AND lesson_id = ?`,
    [auth.user.userId, lesson.id]
  );

  const lessonStatus = nowCompleted ? "completed" : "in_progress";
  if (lp) {
    if (lp.status !== "completed") {
      dbRun(
        `UPDATE lesson_progress SET status = ?, completed_at = CASE WHEN ? = 'completed' THEN ? ELSE completed_at END, updated_at = ? WHERE id = ?`,
        [lessonStatus, lessonStatus, now, now, lp.id]
      );
    }
  } else {
    dbRun(
      `INSERT INTO lesson_progress (id, user_id, lesson_id, course_id, course_version, status, completed_at, time_spent_seconds, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("lprg"),
        auth.user.userId,
        lesson.id,
        lesson.course_id,
        course?.version ?? 1,
        lessonStatus,
        nowCompleted ? now : null,
        Math.round(totalWatchedSeconds),
        now,
      ]
    );
  }

  let xpAwarded = 0;
  let totalXp: number | undefined;
  let courseProgress = null;

  if (newlyCompleted) {
    const xp = awardXp({
      userId: auth.user.userId,
      amount: lesson.xp_reward || 50,
      sourceType: "video_lesson",
      sourceId: lesson.id,
      description: `Completed Video Lesson: ${lesson.title}`,
      idempotencyKey: `video_complete:${auth.user.userId}:${videoId}:v${course?.version ?? 1}`,
    });
    xpAwarded = xp.amount;
    totalXp = xp.totalXp;
    unlockBadge(auth.user.userId, "first_step");
    courseProgress = recalculateCourseProgress(auth.user.userId, lesson.course_id);
  }

  return NextResponse.json({
    ok: true,
    watchedPercent,
    requiredPercent,
    isCompleted: nowCompleted,
    newlyCompleted,
    xpAwarded,
    totalXp,
    courseProgress,
  });
}
