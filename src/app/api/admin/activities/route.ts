import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const activitySchema = z.object({
  title: z.string().trim().min(3).max(160),
  instructions: z.string().trim().min(5).max(1000),
  activityType: z.enum([
    "drag_drop",
    "matching",
    "process_sequence",
    "find_difference",
    "memory",
    "image_id",
    "hotspots",
    "branching_scenario",
    "timed_challenge",
    "knowledge_recall",
  ]),
  courseId: z.string().optional().nullable(),
  passingScore: z.number().int().min(0).max(100).default(70),
  timeLimitSeconds: z.number().int().min(15).max(1800).optional().nullable(),
  xpReward: z.number().int().min(0).max(300).default(60),
  config: z.record(z.string(), z.unknown()),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = activitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid activity payload." }, { status: 400 });
  }

  const d = parsed.data;
  const actId = newId("act");
  const slug =
    d.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    actId.slice(-4);
  const now = nowIso();

  dbRun(
    `INSERT INTO activities (id, course_id, slug, title, instructions, activity_type, config_json, passing_score, time_limit_seconds, xp_reward, is_demo, approval_status, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 'pending_review', ?, ?, ?)`,
    [
      actId,
      d.courseId || null,
      slug,
      d.title,
      d.instructions,
      d.activityType,
      JSON.stringify(d.config),
      d.passingScore,
      d.timeLimitSeconds ?? null,
      d.xpReward,
      auth.user.userId,
      now,
      now,
    ]
  );

  logAudit({
    actorUserId: auth.user.userId,
    action: "ACTIVITY_CREATED",
    entityType: "activity",
    entityId: actId,
    metadata: { title: d.title, activityType: d.activityType },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, activityId: actId, slug }, { status: 201 });
}
