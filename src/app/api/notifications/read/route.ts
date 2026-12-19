import { NextRequest, NextResponse } from "next/server";
import { dbRun } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = (await request.json().catch(() => ({}))) as {
    notificationId?: string;
    markAll?: boolean;
  };

  if (body.markAll) {
    dbRun(`UPDATE notifications SET is_read = 1 WHERE user_id = ?`, [auth.user.userId]);
  } else if (body.notificationId) {
    dbRun(`UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`, [
      body.notificationId,
      auth.user.userId,
    ]);
  }

  return NextResponse.json({ ok: true });
}
