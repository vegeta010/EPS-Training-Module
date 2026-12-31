import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import {
  createUserSession,
  getClientIp,
  type RoleCode,
} from "@/lib/auth/session";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

/**
 * Employee-only server-side demo sign-in.
 * Strictly disabled unless ENABLE_DEMO_ACCOUNTS === "true".
 * Never grants admin, HR, trainer, or manager access, and never exposes passwords.
 */
export async function POST(request: NextRequest) {
  if (process.env.ENABLE_DEMO_ACCOUNTS !== "true") {
    return NextResponse.json(
      { error: "Demo employee sign-in is disabled in this environment." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`demo-login:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many demo sign-in attempts. Please wait ${rl.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  // Strictly restrict to standard learner ("employee") accounts only.
  const row = dbGet<{
    user_id: string;
    email: string;
    role_code: RoleCode;
    employee_code: string;
    department_id: string;
    onboarding_completed: number;
    full_name: string;
  }>(
    `SELECT u.id as user_id, u.email, r.code as role_code,
            e.employee_id as employee_code, e.department_id,
            e.onboarding_completed, e.full_name
     FROM users u
     JOIN roles r ON r.id = u.role_id
     JOIN employees e ON e.user_id = u.id
     WHERE u.id = 'usr_emp_1' AND r.code = 'employee' AND u.is_active = 1`
  );

  if (!row) {
    return NextResponse.json(
      { error: "Demo employee account is not available right now." },
      { status: 404 }
    );
  }

  const { token, expiresAt } = await createUserSession({
    userId: row.user_id,
    roleCode: "employee",
    employeeCode: row.employee_code,
    departmentId: row.department_id,
    userAgent: request.headers.get("user-agent"),
    ipAddress: ip,
  });

  logAudit({
    actorUserId: row.user_id,
    action: "DEMO_EMPLOYEE_LOGIN_SUCCESS",
    entityType: "auth",
    entityId: row.user_id,
    metadata: { role: "employee", employeeCode: row.employee_code },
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
      roleCode: "employee",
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
