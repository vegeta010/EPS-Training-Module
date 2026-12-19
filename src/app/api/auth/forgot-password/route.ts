import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso } from "@/lib/db";
import { generateSecureToken, sha256 } from "@/lib/auth/password";
import { checkRateLimit } from "@/lib/auth/rate-limit";
import { getClientIp } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().trim().email("Enter a valid corporate email address."),
});

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`forgot:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many reset requests. Try again shortly." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const user = dbGet<{ id: string; email: string }>(
    `SELECT id, email FROM users WHERE lower(email) = ? AND is_active = 1`,
    [parsed.data.email.toLowerCase()]
  );

  let devResetLink: string | null = null;

  if (user) {
    const rawToken = generateSecureToken(24);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    dbRun(
      `INSERT INTO password_resets (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
      [newId("prst"), user.id, sha256(rawToken), expiresAt, nowIso()]
    );
    logAudit({
      actorUserId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      entityType: "auth",
      entityId: user.id,
      ipAddress: ip,
    });

    // If SMTP is not configured, expose a clearly marked local-dev test link
    if (!process.env.SMTP_HOST) {
      devResetLink = `/reset-password?token=${rawToken}`;
    }
  }

  return NextResponse.json({
    ok: true,
    message:
      "If an active account matches that email, a password reset link has been issued (valid for 30 minutes).",
    devNotice: devResetLink
      ? "SMTP is not configured in this environment. Use this local test reset link:"
      : undefined,
    devResetLink,
  });
}
