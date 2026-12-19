import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const lessonSchema = z.object({
  courseId: z.string().min(1),
  title: z.string().trim().min(3).max(180),
  summary: z.string().trim().max(1000).default(""),
  transcript: z.string().trim().max(20000).default(""),
  objectives: z.array(z.string()).default([]),
  keyPoints: z.array(z.string()).default([]),
  lessonType: z.enum(["video", "interactive", "simulation", "quiz", "reading"]).default("video"),
  xpReward: z.number().int().min(0).max(500).default(50),
  estimatedMinutes: z.number().int().min(1).max(180).default(10),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = lessonSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid lesson payload." }, { status: 400 });
  }

  const d = parsed.data;
  let mod = dbGet<{ id: string }>(
    `SELECT id FROM modules WHERE course_id = ? ORDER BY sequence_order ASC LIMIT 1`,
    [d.courseId]
  );
  const now = nowIso();
  if (!mod) {
    const newModId = newId("mod");
    dbRun(
      `INSERT INTO modules (id, course_id, title, description, sequence_order, is_locked_by_default, created_at, updated_at)
       VALUES (?, ?, 'Module 1', '', 1, 0, ?, ?)`,
      [newModId, d.courseId, now, now]
    );
    mod = { id: newModId };
  }

  const maxOrder =
    dbGet<{ m: number | null }>(
      `SELECT MAX(sequence_order) as m FROM lessons WHERE course_id = ?`,
      [d.courseId]
    )?.m ?? 0;

  const lessonId = newId("les");
  const slug =
    d.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    lessonId.slice(-4);

  // Never auto-publish unreviewed technical scripts as approved; default to pending_review
  dbRun(
    `INSERT INTO lessons (
      id, module_id, course_id, slug, title, summary, learning_objectives_json, key_points_json,
      definitions_json, transcript, visual_asset_keys_json, sequence_order, lesson_type,
      completion_criteria_json, xp_reward, estimated_minutes, approval_status, is_published, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, '["eps_beads"]', ?, ?, '{"require_video":false}', ?, ?, 'pending_review', 1, ?, ?)`,
    [
      lessonId,
      mod.id,
      d.courseId,
      slug,
      d.title,
      d.summary,
      JSON.stringify(d.objectives),
      JSON.stringify(d.keyPoints),
      d.transcript,
      maxOrder + 1,
      d.lessonType,
      d.xpReward,
      d.estimatedMinutes,
      now,
      now,
    ]
  );

  logAudit({
    actorUserId: auth.user.userId,
    action: "LESSON_CREATED",
    entityType: "lesson",
    entityId: lessonId,
    metadata: { courseId: d.courseId, title: d.title },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, lessonId, slug }, { status: 201 });
}
