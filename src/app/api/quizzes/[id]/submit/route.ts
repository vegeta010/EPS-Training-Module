import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbAll, dbGet, dbRun, newId, nowIso, safeJsonParse } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import {
  awardXp,
  issueCourseCertificate,
  recalculateCourseProgress,
  unlockBadge,
} from "@/lib/gamification";

export const runtime = "nodejs";

const submitSchema = z.object({
  answers: z.record(z.string(), z.unknown()),
  durationSeconds: z.number().int().min(0).max(14400).default(0),
});

function gradeQuestion(
  qType: string,
  correctRaw: unknown,
  submitted: unknown
): boolean {
  if (submitted === undefined || submitted === null) return false;

  switch (qType) {
    case "mcq":
    case "true_false":
    case "image_based":
    case "scenario":
      return String(submitted).trim().toUpperCase() === String(correctRaw).trim().toUpperCase();

    case "multi_select": {
      const exp = Array.isArray(correctRaw)
        ? [...correctRaw].map((x) => String(x).toUpperCase()).sort()
        : [];
      const got = Array.isArray(submitted)
        ? [...submitted].map((x) => String(x).toUpperCase()).sort()
        : [];
      return exp.length === got.length && exp.every((v, i) => v === got[i]);
    }

    case "fill_blank": {
      const val = String(submitted).trim().toLowerCase();
      if (Array.isArray(correctRaw)) {
        return correctRaw.some((c) => String(c).trim().toLowerCase() === val);
      }
      return String(correctRaw).trim().toLowerCase() === val;
    }

    case "matching": {
      const expObj =
        correctRaw && typeof correctRaw === "object"
          ? (correctRaw as Record<string, string>)
          : {};
      const gotObj =
        submitted && typeof submitted === "object"
          ? (submitted as Record<string, string>)
          : {};
      const keys = Object.keys(expObj);
      return keys.length > 0 && keys.every((k) => gotObj[k] === expObj[k]);
    }

    case "ordering": {
      const expArr = Array.isArray(correctRaw) ? correctRaw.map((v) => String(v).trim()) : [];
      const gotArr = Array.isArray(submitted) ? submitted.map((v) => String(v).trim()) : [];
      return expArr.length === gotArr.length && expArr.every((v, i) => v === gotArr[i]);
    }

    default:
      return false;
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid quiz submission payload." }, { status: 400 });
  }

  const quiz = dbGet<{
    id: string;
    slug: string;
    course_id: string | null;
    lesson_id: string | null;
    title: string;
    is_final_assessment: number;
    passing_score: number;
    max_attempts: number;
    xp_reward: number;
  }>(`SELECT * FROM quizzes WHERE id = ? OR slug = ?`, [id, id]);

  if (!quiz) {
    return NextResponse.json({ error: "Assessment not found." }, { status: 404 });
  }

  const prevAttempts = dbAll<{ score_percent: number; passed: number }>(
    `SELECT score_percent, passed FROM quiz_attempts WHERE user_id = ? AND quiz_id = ?`,
    [auth.user.userId, quiz.id]
  );

  if (quiz.max_attempts > 0 && prevAttempts.length >= quiz.max_attempts) {
    return NextResponse.json(
      {
        error: `Maximum attempts (${quiz.max_attempts}) reached for this assessment. Contact your trainer to request a retake.`,
      },
      { status: 403 }
    );
  }

  const questions = dbAll<{
    id: string;
    question_type: string;
    correct_answer_json: string;
    points: number;
  }>(
    `SELECT id, question_type, correct_answer_json, points FROM questions WHERE quiz_id = ? ORDER BY sequence_order ASC`,
    [quiz.id]
  );

  if (questions.length === 0) {
    return NextResponse.json({ error: "This quiz has no configured questions yet." }, { status: 400 });
  }

  let pointsEarned = 0;
  let pointsPossible = 0;
  const gradedRows: Array<{
    questionId: string;
    submitted: unknown;
    isCorrect: boolean;
    points: number;
  }> = [];

  for (const q of questions) {
    const pts = q.points || 10;
    pointsPossible += pts;
    const expected = safeJsonParse<unknown>(q.correct_answer_json, null);
    const submitted = parsed.data.answers[q.id];
    const ok = gradeQuestion(q.question_type, expected, submitted);
    if (ok) pointsEarned += pts;
    gradedRows.push({
      questionId: q.id,
      submitted: submitted ?? null,
      isCorrect: ok,
      points: ok ? pts : 0,
    });
  }

  const scorePercent =
    pointsPossible > 0 ? Math.round((pointsEarned / pointsPossible) * 100) : 0;
  const passed = scorePercent >= quiz.passing_score;

  const course = quiz.course_id
    ? dbGet<{ version: number }>(`SELECT version FROM courses WHERE id = ?`, [quiz.course_id])
    : null;

  let xpAwarded = 0;
  const prevBest = prevAttempts.reduce((m, a) => Math.max(m, a.score_percent), 0);

  if (passed) {
    const baseXp = awardXp({
      userId: auth.user.userId,
      amount: quiz.xp_reward || 100,
      sourceType: "quiz_pass",
      sourceId: quiz.id,
      description: `Passed Assessment: ${quiz.title} (${scorePercent}%)`,
      idempotencyKey: `quiz_pass:${auth.user.userId}:${quiz.id}:v${course?.version ?? 1}`,
    });
    xpAwarded += baseXp.amount;

    // Score improvement XP bonus (idempotent per higher score tier)
    if (prevAttempts.length > 0 && scorePercent > prevBest) {
      const impXp = awardXp({
        userId: auth.user.userId,
        amount: 30,
        sourceType: "quiz_improvement",
        sourceId: quiz.id,
        description: `Improved Assessment Score on ${quiz.title} (${prevBest}% -> ${scorePercent}%)`,
        idempotencyKey: `quiz_improve:${auth.user.userId}:${quiz.id}:${scorePercent}`,
      });
      xpAwarded += impXp.amount;
    }
  }

  const attemptId = newId("qatt");
  const now = nowIso();

  dbRun(
    `INSERT INTO quiz_attempts (id, user_id, quiz_id, course_version, attempt_number, score_percent, points_earned, points_possible, passed, status, started_at, submitted_at, duration_seconds, xp_awarded)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?, ?)`,
    [
      attemptId,
      auth.user.userId,
      quiz.id,
      course?.version ?? 1,
      prevAttempts.length + 1,
      scorePercent,
      pointsEarned,
      pointsPossible,
      passed ? 1 : 0,
      now,
      now,
      parsed.data.durationSeconds,
      xpAwarded,
    ]
  );

  for (const g of gradedRows) {
    dbRun(
      `INSERT INTO quiz_answers (id, attempt_id, question_id, submitted_answer_json, is_correct, points_earned, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("qans"),
        attemptId,
        g.questionId,
        JSON.stringify(g.submitted),
        g.isCorrect ? 1 : 0,
        g.points,
        now,
      ]
    );
  }

  let unlockedNextCourseSlug: string | null = null;
  let certificateCode: string | null = null;

  if (passed && quiz.course_id) {
    unlockBadge(auth.user.userId, "first_step");
    const prog = recalculateCourseProgress(auth.user.userId, quiz.course_id);
    unlockedNextCourseSlug = prog.unlockedNextCourseSlug;

    if (quiz.is_final_assessment || quiz.lesson_id === null) {
      const cert = issueCourseCertificate({
        userId: auth.user.userId,
        courseId: quiz.course_id,
        assessmentScore: scorePercent,
      });
      if (cert) certificateCode = cert.certificateCode;
    }
  }

  return NextResponse.json({
    ok: true,
    attemptId,
    scorePercent,
    pointsEarned,
    pointsPossible,
    passed,
    passingScore: quiz.passing_score,
    xpAwarded,
    unlockedNextCourseSlug,
    certificateCode,
  });
}
