import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbGet, dbRun, nowIso } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { getClientIp, requireApiAuth } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const schema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const userRow = dbGet<{ password_hash: string }>(
    `SELECT password_hash FROM users WHERE id = ?`,
    [auth.user.userId]
  );
  if (!userRow) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  const valid = await verifyPassword(parsed.data.currentPassword, userRow.password_hash);
  if (!valid) {
    return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
  }

  const nextHash = await hashPassword(parsed.data.newPassword);
  dbRun(`UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?`, [
    nextHash,
    nowIso(),
    auth.user.userId,
  ]);

  logAudit({
    actorUserId: auth.user.userId,
    action: "PASSWORD_CHANGED",
    entityType: "auth",
    entityId: auth.user.userId,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, message: "Password updated successfully." });
}
