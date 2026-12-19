import { NextRequest, NextResponse } from "next/server";
import { getClientIp, getCurrentUser, revokeSession } from "@/lib/auth/session";
import { SESSION_COOKIE_NAME } from "@/lib/auth/jwt";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (user) {
    await revokeSession(user.sessionId);
    logAudit({
      actorUserId: user.userId,
      action: "LOGOUT",
      entityType: "auth",
      entityId: user.sessionId,
      ipAddress: getClientIp(request),
    });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
