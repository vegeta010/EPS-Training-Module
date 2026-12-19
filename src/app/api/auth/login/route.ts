import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  createUserSession,
  getClientIp,
  type RoleCode,
} from "@/lib/auth/session";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const loginSchema = z
  .object({
    employeeId: z.string().trim().optional().default(""),
    email: z.string().trim().optional().default(""),
    password: z.string().min(1, "Password is required"),
  })
  .refine((v) => v.employeeId.length > 0 || v.email.length > 0, {
    message: "Please enter your Employee ID or Email address.",
  });

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid credentials format." },
      { status: 400 }
    );
  }

  const { employeeId, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase();
  const normalizedEmpId = employeeId.toUpperCase();

  let row:
    | {
        user_id: string;
        email: string;
        password_hash: string;
        is_active: number;
        role_code: RoleCode;
        employee_code: string;
        department_id: string;
        onboarding_completed: number;
        full_name: string;
      }
    | undefined;

  if (normalizedEmail && normalizedEmpId) {
    row = dbGet(
      `SELECT u.id as user_id, u.email, u.password_hash, u.is_active,
              r.code as role_code, e.employee_id as employee_code,
              e.department_id, e.onboarding_completed, e.full_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN employees e ON e.user_id = u.id
       WHERE lower(u.email) = ? AND upper(e.employee_id) = ?`,
      [normalizedEmail, normalizedEmpId]
    );
  } else if (normalizedEmail) {
    row = dbGet(
      `SELECT u.id as user_id, u.email, u.password_hash, u.is_active,
              r.code as role_code, e.employee_id as employee_code,
              e.department_id, e.onboarding_completed, e.full_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN employees e ON e.user_id = u.id
       WHERE lower(u.email) = ?`,
      [normalizedEmail]
    );
  } else {
    row = dbGet(
      `SELECT u.id as user_id, u.email, u.password_hash, u.is_active,
              r.code as role_code, e.employee_id as employee_code,
              e.department_id, e.onboarding_completed, e.full_name
       FROM users u
       JOIN roles r ON r.id = u.role_id
       JOIN employees e ON e.user_id = u.id
       WHERE upper(e.employee_id) = ?`,
      [normalizedEmpId]
    );
  }

  if (!row) {
    logAudit({
      actorUserId: null,
      action: "LOGIN_FAILED",
      entityType: "auth",
      metadata: { email: normalizedEmail || null, employeeId: normalizedEmpId || null },
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Invalid Employee ID, email address, or password." },
      { status: 401 }
    );
  }

  if (!row.is_active) {
    return NextResponse.json(
      { error: "Your academy account has been deactivated. Contact HR or System Administration." },
      { status: 403 }
    );
  }

  const ok = await verifyPassword(password, row.password_hash);
  if (!ok) {
    logAudit({
      actorUserId: row.user_id,
      action: "LOGIN_FAILED_PASSWORD",
      entityType: "auth",
      ipAddress: ip,
    });
    return NextResponse.json(
      { error: "Invalid Employee ID, email address, or password." },
      { status: 401 }
    );
  }

  const { token, expiresAt } = await createUserSession({
    userId: row.user_id,
    roleCode: row.role_code,
    employeeCode: row.employee_code,
    departmentId: row.department_id,
    userAgent: request.headers.get("user-agent"),
    ipAddress: ip,
  });

  logAudit({
    actorUserId: row.user_id,
    action: "LOGIN_SUCCESS",
    entityType: "auth",
    entityId: row.user_id,
    metadata: { role: row.role_code, employeeCode: row.employee_code },
    ipAddress: ip,
  });

  const redirectTo = row.onboarding_completed ? "/dashboard" : "/onboarding";

  const response = NextResponse.json({
    ok: true,
    redirectTo,
    user: {
      userId: row.user_id,
      email: row.email,
      fullName: row.full_name,
      roleCode: row.role_code,
      employeeCode: row.employee_code,
      onboardingCompleted: Boolean(row.onboarding_completed),
    },
  });

  response.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });

  return response;
}
