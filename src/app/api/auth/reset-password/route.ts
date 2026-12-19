import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, nowIso } from "@/lib/db";
import { hashPassword, sha256 } from "@/lib/auth/password";
import { getClientIp } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const schema = z.object({
  token: z.string().min(10, "Invalid reset token"),
  newPassword: z.string().min(8, "Password must be at least 8 characters"),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const record = dbGet<{
    id: string;
    user_id: string;
    expires_at: string;
    used_at: string | null;
  }>(
    `SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = ?`,
    [sha256(parsed.data.token)]
  );

  if (!record || record.used_at || new Date(record.expires_at).getTime() < Date.now()) {
    return NextResponse.json(
      { error: "This password reset link is invalid or has expired." },
      { status: 400 }
    );
  }

  const hashed = await hashPassword(parsed.data.newPassword);
  const now = nowIso();

  dbRun(`UPDATE users SET password_hash = ?, must_reset_password = 0, updated_at = ? WHERE id = ?`, [
    hashed,
    now,
    record.user_id,
  ]);
  dbRun(`UPDATE password_resets SET used_at = ? WHERE id = ?`, [now, record.id]);
  dbRun(`UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL`, [
    now,
    record.user_id,
  ]);

  logAudit({
    actorUserId: record.user_id,
    action: "PASSWORD_RESET_COMPLETED",
    entityType: "auth",
    entityId: record.user_id,
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({
    ok: true,
    message: "Your password has been updated securely. Please sign in with your new password.",
  });
}
