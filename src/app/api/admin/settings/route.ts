import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbAll, dbRun, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { createNotification } from "@/lib/gamification";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "hr_admin", "training_admin"]);
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => null)) as {
    action?: "update_setting" | "revoke_certificate" | "broadcast_notification";
    key?: string;
    value?: unknown;
    certificateId?: string;
    title?: string;
    message?: string;
    type?: "assignment" | "assessment" | "certificate" | "deadline" | "system";
    departmentId?: string | null;
  } | null;

  if (!body?.action) {
    return NextResponse.json({ error: "Missing action." }, { status: 400 });
  }

  const now = nowIso();

  if (body.action === "update_setting" && body.key) {
    if (body.key === "leaderboard_enabled" || body.key === "ai_companion_config" || body.key === "brand_config") {
      if (auth.user.roleCode !== "super_admin") {
        return NextResponse.json({ error: "Super Admin required for global settings." }, { status: 403 });
      }
    }
    dbRun(
      `INSERT INTO system_settings (key, value_json, updated_by, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
      [body.key, JSON.stringify(body.value ?? {}), auth.user.userId, now]
    );
    logAudit({
      actorUserId: auth.user.userId,
      action: "SETTING_UPDATED",
      entityType: "system_settings",
      entityId: body.key,
      metadata: { value: body.value },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "revoke_certificate" && body.certificateId) {
    dbRun(`UPDATE certificates SET status = 'revoked' WHERE id = ?`, [body.certificateId]);
    logAudit({
      actorUserId: auth.user.userId,
      action: "CERTIFICATE_REVOKED",
      entityType: "certificate",
      entityId: body.certificateId,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true });
  }

  if (body.action === "broadcast_notification" && body.title && body.message) {
    const targets = body.departmentId
      ? dbAll<{ user_id: string }>(`SELECT user_id FROM employees WHERE department_id = ?`, [
          body.departmentId,
        ])
      : dbAll<{ user_id: string }>(`SELECT user_id FROM employees`);

    for (const t of targets) {
      createNotification({
        userId: t.user_id,
        type: body.type || "system",
        title: body.title,
        message: body.message,
        actionUrl: "/journey",
      });
    }

    logAudit({
      actorUserId: auth.user.userId,
      action: "NOTIFICATION_BROADCAST",
      entityType: "notification",
      metadata: { recipients: targets.length, title: body.title },
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ ok: true, recipients: targets.length });
  }

  return NextResponse.json({ error: "Unsupported settings action." }, { status: 400 });
}
