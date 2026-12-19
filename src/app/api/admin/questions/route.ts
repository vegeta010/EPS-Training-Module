import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const questionSchema = z.object({
  quizId: z.string().min(1),
  questionType: z.enum([
    "mcq",
    "multi_select",
    "true_false",
    "fill_blank",
    "matching",
    "image_based",
    "scenario",
    "ordering",
  ]),
  prompt: z.string().trim().min(5).max(1000),
  scenarioContext: z.string().trim().optional().nullable(),
  imageAssetKey: z.string().trim().optional().nullable(),
  explanation: z.string().trim().min(3).max(1500),
  difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  points: z.number().int().min(1).max(100).default(10),
  options: z
    .array(
      z.object({
        key: z.string(),
        label: z.string(),
        isCorrect: z.boolean().optional(),
        matchTarget: z.string().optional(),
      })
    )
    .default([]),
  correctAnswer: z.unknown(),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = questionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid question." }, { status: 400 });
  }

  const d = parsed.data;
  const qId = newId("qst");
  const now = nowIso();

  dbRun(
    `INSERT INTO questions (id, quiz_id, question_type, prompt, scenario_context, image_asset_key, correct_answer_json, explanation, difficulty, points, sequence_order, approval_status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 99, 'pending_review', ?, ?)`,
    [
      qId,
      d.quizId,
      d.questionType,
      d.prompt,
      d.scenarioContext ?? null,
      d.imageAssetKey ?? null,
      JSON.stringify(d.correctAnswer),
      d.explanation,
      d.difficulty,
      d.points,
      now,
      now,
    ]
  );

  d.options.forEach((opt, idx) => {
    dbRun(
      `INSERT INTO answer_options (id, question_id, option_key, label, match_target, is_correct, sequence_order)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("opt"),
        qId,
        opt.key,
        opt.label,
        opt.matchTarget ?? null,
        opt.isCorrect ? 1 : 0,
        idx + 1,
      ]
    );
  });

  logAudit({
    actorUserId: auth.user.userId,
    action: "QUESTION_CREATED",
    entityType: "question",
    entityId: qId,
    metadata: { quizId: d.quizId, type: d.questionType },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, questionId: qId }, { status: 201 });
}
