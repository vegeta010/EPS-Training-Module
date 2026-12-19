import "@/lib/db/seed";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { dbGet, dbRun, isServerlessRuntime, newId, nowIso } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  signSessionJwt,
  verifySessionJwt,
} from "./jwt";
import { sha256 } from "./password";

export type RoleCode =
  | "super_admin"
  | "hr_admin"
  | "training_admin"
  | "department_manager"
  | "trainer"
  | "employee";

export interface AuthUser {
  userId: string;
  email: string;
  roleCode: RoleCode;
  roleName: string;
  employeeRecordId: string;
  employeeCode: string;
  fullName: string;
  departmentId: string;
  departmentCode: string;
  departmentName: string;
  designation: string;
  joiningDate: string;
  assignedPathId: string | null;
  assignedPathTitle: string | null;
  trainingDeadline: string | null;
  onboardingCompleted: boolean;
  currentLevelNumber: number;
  totalXp: number;
  currentStreak: number;
  longestStreak: number;
  preferredLanguage: "en" | "hi";
  reducedMotion: boolean;
  avatarInitials: string;
  sessionId: string;
}

export const ADMIN_PANEL_ROLES: RoleCode[] = [
  "super_admin",
  "hr_admin",
  "training_admin",
  "department_manager",
  "trainer",
];

export function hasAnyRole(user: AuthUser, roles: RoleCode[]): boolean {
  if (user.roleCode === "super_admin") return true;
  return roles.includes(user.roleCode);
}

export function isFullAdmin(user: AuthUser): boolean {
  return ["super_admin", "hr_admin", "training_admin"].includes(user.roleCode);
}

export function getLearnerRank(totalXp: number, hasCertificate = false): {
  title: string;
  nextTitle: string | null;
  minXp: number;
  nextXp: number | null;
  progressPercent: number;
} {
  if (hasCertificate && totalXp >= 1500) {
    return {
      title: "Certified Learner",
      nextTitle: null,
      minXp: 1500,
      nextXp: null,
      progressPercent: 100,
    };
  }
  const tiers = [
    { title: "Beginner", minXp: 0, nextXp: 250, nextTitle: "Explorer" },
    { title: "Explorer", minXp: 250, nextXp: 700, nextTitle: "Practitioner" },
    { title: "Practitioner", minXp: 700, nextXp: 1500, nextTitle: "Advanced Learner" },
    { title: "Advanced Learner", minXp: 1500, nextXp: 2500, nextTitle: "Certified Learner" },
    { title: "Certified Learner", minXp: 2500, nextXp: null, nextTitle: null },
  ];
  for (let i = tiers.length - 1; i >= 0; i--) {
    const t = tiers[i];
    if (totalXp >= t.minXp) {
      const progressPercent = t.nextXp
        ? Math.min(100, Math.round(((totalXp - t.minXp) / (t.nextXp - t.minXp)) * 100))
        : 100;
      return { ...t, progressPercent };
    }
  }
  return { title: "Beginner", nextTitle: "Explorer", minXp: 0, nextXp: 250, progressPercent: 0 };
}

export async function createUserSession(params: {
  userId: string;
  roleCode: RoleCode;
  employeeCode: string;
  departmentId: string;
  userAgent?: string | null;
  ipAddress?: string | null;
}): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const sessionId = newId("ses");
  const ttlSeconds = 60 * 60 * 24 * 7; // 7 days
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  const token = await signSessionJwt(
    {
      sid: sessionId,
      sub: params.userId,
      role: params.roleCode,
      empCode: params.employeeCode,
      deptId: params.departmentId,
    },
    ttlSeconds
  );

  dbRun(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, ip_address, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      params.userId,
      sha256(token),
      params.userAgent ?? null,
      params.ipAddress ?? null,
      expiresAt.toISOString(),
      nowIso(),
    ]
  );

  dbRun(`UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?`, [
    nowIso(),
    nowIso(),
    params.userId,
  ]);

  return { token, sessionId, expiresAt };
}

export async function revokeSession(sessionId: string): Promise<void> {
  dbRun(`UPDATE sessions SET revoked_at = ? WHERE id = ?`, [nowIso(), sessionId]);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionJwt(token);
  if (!payload) return null;

  const session = dbGet<{
    id: string;
    user_id: string;
    expires_at: string;
    revoked_at: string | null;
  }>(
    `SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = ? AND token_hash = ?`,
    [payload.sid, sha256(token)]
  );

  if (session) {
    if (session.revoked_at || new Date(session.expires_at).getTime() < Date.now()) {
      return null;
    }
  } else if (!isServerlessRuntime()) {
    return null;
  }

  const effectiveUserId = session?.user_id ?? payload.sub;
  const effectiveSessionId = session?.id ?? payload.sid;

  const row = dbGet<{
    user_id: string;
    email: string;
    is_active: number;
    role_code: RoleCode;
    role_name: string;
    emp_id: string;
    employee_code: string;
    full_name: string;
    department_id: string;
    department_code: string;
    department_name: string;
    designation: string;
    joining_date: string;
    assigned_path_id: string | null;
    assigned_path_title: string | null;
    training_deadline: string | null;
    onboarding_completed: number;
    current_level_number: number;
    total_xp: number;
    current_streak: number;
    longest_streak: number;
    preferred_language: string;
    reduced_motion: number;
    avatar_initials: string;
  }>(
    `SELECT
       u.id as user_id, u.email, u.is_active,
       r.code as role_code, r.name as role_name,
       e.id as emp_id, e.employee_id as employee_code, e.full_name,
       e.department_id, d.code as department_code, d.name as department_name,
       e.designation, e.joining_date, e.assigned_path_id,
       lp.title as assigned_path_title, e.training_deadline,
       e.onboarding_completed, e.current_level_number, e.total_xp,
       e.current_streak, e.longest_streak, e.preferred_language,
       e.reduced_motion, e.avatar_initials
     FROM users u
     JOIN roles r ON r.id = u.role_id
     JOIN employees e ON e.user_id = u.id
     JOIN departments d ON d.id = e.department_id
     LEFT JOIN learning_paths lp ON lp.id = e.assigned_path_id
     WHERE u.id = ?`,
    [effectiveUserId]
  );

  if (!row || !row.is_active) return null;

  return {
    userId: row.user_id,
    email: row.email,
    roleCode: row.role_code,
    roleName: row.role_name,
    employeeRecordId: row.emp_id,
    employeeCode: row.employee_code,
    fullName: row.full_name,
    departmentId: row.department_id,
    departmentCode: row.department_code,
    departmentName: row.department_name,
    designation: row.designation,
    joiningDate: row.joining_date,
    assignedPathId: row.assigned_path_id,
    assignedPathTitle: row.assigned_path_title,
    trainingDeadline: row.training_deadline,
    onboardingCompleted: Boolean(row.onboarding_completed),
    currentLevelNumber: row.current_level_number,
    totalXp: row.total_xp,
    currentStreak: row.current_streak,
    longestStreak: row.longest_streak,
    preferredLanguage: row.preferred_language === "hi" ? "hi" : "en",
    reducedMotion: Boolean(row.reduced_motion),
    avatarInitials: row.avatar_initials,
    sessionId: effectiveSessionId,
  };
}

export async function requireApiAuth(): Promise<
  { user: AuthUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Authentication required. Please sign in to EPACK EPS Academy." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireApiRole(
  allowedRoles: RoleCode[]
): Promise<
  { user: AuthUser; error?: never } | { user?: never; error: NextResponse }
> {
  const res = await requireApiAuth();
  if (res.error) return res;
  if (!hasAnyRole(res.user, allowedRoles)) {
    return {
      error: NextResponse.json(
        { error: "Forbidden: insufficient role permissions for this operation." },
        { status: 403 }
      ),
    };
  }
  return { user: res.user };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "127.0.0.1";
}
