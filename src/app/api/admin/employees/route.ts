import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbAll, dbGet, dbRun, newId, nowIso } from "@/lib/db";
import { hashPassword, generateSecureToken, sha256 } from "@/lib/auth/password";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const createEmpSchema = z.object({
  employeeCode: z.string().trim().min(3).max(40),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).default("WelcomeEPACK!2026"),
  departmentId: z.string().min(1),
  roleCode: z.enum([
    "super_admin",
    "hr_admin",
    "training_admin",
    "department_manager",
    "trainer",
    "employee",
  ]),
  designation: z.string().trim().min(2).max(100),
  assignedPathId: z.string().optional().nullable(),
  trainingDeadline: z.string().optional().nullable(),
});

export async function GET() {
  const auth = await requireApiRole([
    "super_admin",
    "hr_admin",
    "training_admin",
    "department_manager",
  ]);
  if (auth.error) return auth.error;

  const isDeptMgr = auth.user.roleCode === "department_manager";
  const rows = isDeptMgr
    ? dbAll(
        `SELECT u.id as user_id, u.email, u.is_active, r.code as role_code, r.name as role_name,
                e.employee_id as employee_code, e.full_name, e.department_id, d.name as department_name,
                e.designation, e.joining_date, e.training_deadline, e.current_level_number, e.total_xp
         FROM users u
         JOIN roles r ON r.id = u.role_id
         JOIN employees e ON e.user_id = u.id
         JOIN departments d ON d.id = e.department_id
         WHERE e.department_id = ?
         ORDER BY e.full_name ASC`,
        [auth.user.departmentId]
      )
    : dbAll(
        `SELECT u.id as user_id, u.email, u.is_active, r.code as role_code, r.name as role_name,
                e.employee_id as employee_code, e.full_name, e.department_id, d.name as department_name,
                e.designation, e.joining_date, e.training_deadline, e.current_level_number, e.total_xp
         FROM users u
         JOIN roles r ON r.id = u.role_id
         JOIN employees e ON e.user_id = u.id
         JOIN departments d ON d.id = e.department_id
         ORDER BY e.full_name ASC`
      );

  return NextResponse.json({
    scopedDepartment: isDeptMgr ? auth.user.departmentName : null,
    employees: rows,
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "hr_admin"]);
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = createEmpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || "Invalid employee details." }, { status: 400 });
  }

  const d = parsed.data;
  if (d.roleCode === "super_admin" && auth.user.roleCode !== "super_admin") {
    return NextResponse.json({ error: "Only Super Admin can assign Super Admin role." }, { status: 403 });
  }

  const role = dbGet<{ id: string }>(`SELECT id FROM roles WHERE code = ?`, [d.roleCode]);
  if (!role) return NextResponse.json({ error: "Invalid role." }, { status: 400 });

  const existsEmail = dbGet(`SELECT id FROM users WHERE lower(email) = ?`, [d.email.toLowerCase()]);
  if (existsEmail) {
    return NextResponse.json({ error: "An employee with this email already exists." }, { status: 409 });
  }
  const existsCode = dbGet(`SELECT id FROM employees WHERE upper(employee_id) = ?`, [
    d.employeeCode.toUpperCase(),
  ]);
  if (existsCode) {
    return NextResponse.json({ error: "Employee ID already exists." }, { status: 409 });
  }

  const userId = newId("usr");
  const empId = newId("emp");
  const now = nowIso();
  const initials = d.fullName
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const pwdHash = await hashPassword(d.password);

  dbRun(
    `INSERT INTO users (id, email, password_hash, role_id, is_active, must_reset_password, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, 1, ?, ?)`,
    [userId, d.email.toLowerCase(), pwdHash, role.id, now, now]
  );

  dbRun(
    `INSERT INTO employees (id, user_id, employee_id, full_name, department_id, designation, joining_date, assigned_path_id, training_deadline, onboarding_completed, current_level_number, total_xp, current_streak, longest_streak, avatar_initials, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, 0, 0, 0, ?, ?, ?)`,
    [
      empId,
      userId,
      d.employeeCode.toUpperCase(),
      d.fullName,
      d.departmentId,
      d.designation,
      now.slice(0, 10),
      d.assignedPathId || "path_common",
      d.trainingDeadline || null,
      initials || "EP",
      now,
      now,
    ]
  );

  // Enrol in all published courses (Level 1 unlocked, rest locked)
  const courses = dbAll<{ id: string; level_number: number }>(
    `SELECT id, level_number FROM courses WHERE is_published = 1 AND is_archived = 0 ORDER BY level_number ASC`
  );
  for (const c of courses) {
    dbRun(
      `INSERT OR IGNORE INTO employee_enrolments (id, user_id, course_id, course_version, status, progress_percent, assigned_by, due_date, created_at, updated_at)
       VALUES (?, ?, ?, 1, ?, 0, ?, ?, ?, ?)`,
      [
        newId("enr"),
        userId,
        c.id,
        c.level_number === 1 ? "unlocked" : "locked",
        auth.user.userId,
        d.trainingDeadline || null,
        now,
        now,
      ]
    );
  }

  logAudit({
    actorUserId: auth.user.userId,
    action: "EMPLOYEE_CREATED",
    entityType: "employee",
    entityId: userId,
    metadata: { employeeCode: d.employeeCode, departmentId: d.departmentId, role: d.roleCode },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, userId, employeeCode: d.employeeCode.toUpperCase() }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "hr_admin"]);
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    userId?: string;
    action?: "toggle_active" | "issue_reset_link" | "update_department";
    departmentId?: string;
    trainingDeadline?: string;
  } | null;

  if (!body?.userId || !body.action) {
    return NextResponse.json({ error: "Missing userId or action." }, { status: 400 });
  }

  const now = nowIso();
  if (body.action === "toggle_active") {
    const u = dbGet<{ is_active: number }>(`SELECT is_active FROM users WHERE id = ?`, [body.userId]);
    if (!u) return NextResponse.json({ error: "User not found." }, { status: 404 });
    const next = u.is_active ? 0 : 1;
    dbRun(`UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?`, [next, now, body.userId]);
    if (!next) {
      dbRun(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`, [
        now,
        body.userId,
      ]);
    }
    logAudit({
      actorUserId: auth.user.userId,
      action: next ? "EMPLOYEE_REACTIVATED" : "EMPLOYEE_DEACTIVATED",
      entityType: "employee",
      entityId: body.userId,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, isActive: Boolean(next) });
  }

  if (body.action === "issue_reset_link") {
    const raw = generateSecureToken(24);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    dbRun(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
      [newId("prst"), body.userId, sha256(raw), expiresAt, now]
    );
    logAudit({
      actorUserId: auth.user.userId,
      action: "ADMIN_ISSUED_PASSWORD_RESET",
      entityType: "employee",
      entityId: body.userId,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, resetLink: `/reset-password?token=${raw}` });
  }

  if (body.action === "update_department" && body.departmentId) {
    dbRun(
      `UPDATE employees SET department_id = ?, training_deadline = COALESCE(?, training_deadline), updated_at = ? WHERE user_id = ?`,
      [body.departmentId, body.trainingDeadline || null, now, body.userId]
    );
    logAudit({
      actorUserId: auth.user.userId,
      action: "EMPLOYEE_UPDATED",
      entityType: "employee",
      entityId: body.userId,
      metadata: { departmentId: body.departmentId },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
}
