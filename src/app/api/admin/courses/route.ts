import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const createCourseSchema = z.object({
  title: z.string().trim().min(3).max(160),
  subtitle: z.string().trim().max(200).optional().default(""),
  description: z.string().trim().max(2000).optional().default(""),
  levelNumber: z.number().int().min(1).max(30).default(10),
  category: z.string().trim().max(80).default("Department Module"),
  estimatedMinutes: z.number().int().min(5).max(600).default(30),
  passingScore: z.number().int().min(0).max(100).default(75),
  thumbnailKey: z.string().trim().default("eps_beads"),
  approvalStatus: z.enum(["draft", "pending_review", "approved"]).default("pending_review"),
});

export async function GET() {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer", "hr_admin"]);
  if (auth.error) return auth.error;

  const courses = dbAll(
    `SELECT c.*,
            (SELECT COUNT(*) FROM modules m WHERE m.course_id = c.id) as module_count,
            (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id) as lesson_count
     FROM courses c
     ORDER BY c.level_number ASC, c.created_at ASC`
  );
  return NextResponse.json({ courses });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createCourseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid course input." }, { status: 400 });
  }

  const d = parsed.data;
  const courseId = newId("crs");
  const slug =
    d.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    courseId.slice(-4);
  const now = nowIso();

  dbRun(
    `INSERT INTO courses (id, slug, title, subtitle, description, level_number, category, is_demo, approval_status, version, estimated_minutes, passing_score, is_published, is_archived, thumbnail_key, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 1, ?, ?, 1, 0, ?, ?, ?, ?)`,
    [
      courseId,
      slug,
      d.title,
      d.subtitle,
      d.description,
      d.levelNumber,
      d.category,
      d.approvalStatus,
      d.estimatedMinutes,
      d.passingScore,
      d.thumbnailKey,
      auth.user.userId,
      now,
      now,
    ]
  );

  // Create default module & initial course_versions record
  const modId = newId("mod");
  dbRun(
    `INSERT INTO modules (id, course_id, title, description, sequence_order, is_locked_by_default, created_at, updated_at)
     VALUES (?, ?, 'Module 1: Core Lessons', 'Primary learning sequence', 1, 0, ?, ?)`,
    [modId, courseId, now, now]
  );
  dbRun(
    `INSERT INTO course_versions (id, course_id, version_number, changelog, snapshot_json, published_by, created_at)
     VALUES (?, ?, 1, 'Initial course created in Admin Studio', ?, ?, ?)`,
    [newId("cver"), courseId, JSON.stringify(d), auth.user.userId, now]
  );

  logAudit({
    actorUserId: auth.user.userId,
    action: "COURSE_CREATED",
    entityType: "course",
    entityId: courseId,
    metadata: { title: d.title, approvalStatus: d.approvalStatus },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, courseId, slug, moduleId: modId }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    courseId?: string;
    action?: "bump_version" | "toggle_archive" | "update_status" | "assign_department";
    approvalStatus?: "draft" | "pending_review" | "approved";
    changelog?: string;
    departmentId?: string;
    dueDate?: string;
  } | null;

  if (!body?.courseId || !body.action) {
    return NextResponse.json({ error: "Missing courseId or action." }, { status: 400 });
  }

  const course = dbGet<{ id: string; title: string; version: number; is_archived: number }>(
    `SELECT id, title, version, is_archived FROM courses WHERE id = ?`,
    [body.courseId]
  );
  if (!course) return NextResponse.json({ error: "Course not found." }, { status: 404 });

  const now = nowIso();

  if (body.action === "bump_version") {
    const nextVer = course.version + 1;
    dbRun(`UPDATE courses SET version = ?, updated_at = ? WHERE id = ?`, [nextVer, now, course.id]);
    dbRun(
      `INSERT INTO course_versions (id, course_id, version_number, changelog, snapshot_json, published_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("cver"),
        course.id,
        nextVer,
        body.changelog || `Revised to v${nextVer}.0 (historical completions preserved)`,
        JSON.stringify({ title: course.title, version: nextVer }),
        auth.user.userId,
        now,
      ]
    );
    logAudit({
      actorUserId: auth.user.userId,
      action: "COURSE_VERSION_BUMPED",
      entityType: "course",
      entityId: course.id,
      metadata: { nextVer },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, version: nextVer });
  }

  if (body.action === "toggle_archive") {
    const nextArchived = course.is_archived ? 0 : 1;
    dbRun(`UPDATE courses SET is_archived = ?, updated_at = ? WHERE id = ?`, [
      nextArchived,
      now,
      course.id,
    ]);
    logAudit({
      actorUserId: auth.user.userId,
      action: nextArchived ? "COURSE_ARCHIVED" : "COURSE_RESTORED",
      entityType: "course",
      entityId: course.id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, isArchived: Boolean(nextArchived) });
  }

  if (body.action === "update_status" && body.approvalStatus) {
    const nextIsDemo = body.approvalStatus === "approved" ? 0 : 1;
    dbRun(`UPDATE courses SET approval_status = ?, is_demo = ?, updated_at = ? WHERE id = ?`, [
      body.approvalStatus,
      nextIsDemo,
      now,
      course.id,
    ]);
    logAudit({
      actorUserId: auth.user.userId,
      action: "COURSE_APPROVAL_UPDATED",
      entityType: "course",
      entityId: course.id,
      metadata: { approvalStatus: body.approvalStatus, isDemo: Boolean(nextIsDemo) },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "assign_department" && body.departmentId) {
    const members = dbAll<{ user_id: string }>(
      `SELECT user_id FROM employees WHERE department_id = ?`,
      [body.departmentId]
    );
    for (const m of members) {
      dbRun(
        `INSERT OR IGNORE INTO employee_enrolments (id, user_id, course_id, course_version, status, progress_percent, assigned_by, due_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, 'unlocked', 0, ?, ?, ?, ?)`,
        [newId("enr"), m.user_id, course.id, course.version, auth.user.userId, body.dueDate || null, now, now]
      );
      dbRun(
        `UPDATE employee_enrolments SET status = CASE WHEN status = 'locked' THEN 'unlocked' ELSE status END, due_date = COALESCE(?, due_date), updated_at = ? WHERE user_id = ? AND course_id = ?`,
        [body.dueDate || null, now, m.user_id, course.id]
      );
    }
    logAudit({
      actorUserId: auth.user.userId,
      action: "COURSE_ASSIGNED_DEPARTMENT",
      entityType: "course",
      entityId: course.id,
      metadata: { departmentId: body.departmentId, count: members.length },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, assignedCount: members.length });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
