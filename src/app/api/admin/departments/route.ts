import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbAll, dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "hr_admin", "training_admin"]);
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    kind?: "department" | "learning_path";
    code?: string;
    name?: string;
    description?: string;
    departmentId?: string | null;
    courseIds?: string[];
  } | null;

  if (!body?.kind || !body.name) {
    return NextResponse.json({ error: "Invalid department or learning path payload." }, { status: 400 });
  }

  const now = nowIso();

  if (body.kind === "department") {
    const id = newId("dept");
    const code = (body.code || body.name.slice(0, 5)).toUpperCase().replace(/[^A-Z0-9]/g, "");
    dbRun(
      `INSERT INTO departments (id, code, name, description, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, code, body.name.trim(), body.description || "", now, now]
    );
    logAudit({
      actorUserId: auth.user.userId,
      action: "DEPARTMENT_CREATED",
      entityType: "department",
      entityId: id,
      metadata: { code, name: body.name },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, id }, { status: 201 });
  }

  const pathId = newId("path");
  const slug =
    body.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    pathId.slice(-4);

  dbRun(
    `INSERT INTO learning_paths (id, slug, title, description, department_id, is_common, is_active, created_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, 1, ?, ?, ?)`,
    [pathId, slug, body.name.trim(), body.description || "", body.departmentId || null, auth.user.userId, now, now]
  );

  const courseIds = Array.isArray(body.courseIds) ? body.courseIds : ["crs_lvl_01"];
  courseIds.forEach((cid, idx) => {
    dbRun(
      `INSERT OR IGNORE INTO learning_path_courses (id, learning_path_id, course_id, sequence_order, is_mandatory) VALUES (?, ?, ?, ?, 1)`,
      [newId("lpc"), pathId, cid, idx + 1]
    );
  });

  logAudit({
    actorUserId: auth.user.userId,
    action: "LEARNING_PATH_CREATED",
    entityType: "learning_path",
    entityId: pathId,
    metadata: { name: body.name, courses: courseIds.length },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, id: pathId }, { status: 201 });
}

export async function GET() {
  const auth = await requireApiRole(["super_admin", "hr_admin", "training_admin", "department_manager"]);
  if (auth.error) return auth.error;
  const departments = dbAll(`SELECT * FROM departments ORDER BY name ASC`);
  const paths = dbAll(`SELECT * FROM learning_paths ORDER BY title ASC`);
  return NextResponse.json({ departments, paths });
}
