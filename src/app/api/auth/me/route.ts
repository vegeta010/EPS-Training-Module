import { NextResponse } from "next/server";
import { getCurrentUser, getLearnerRank } from "@/lib/auth/session";
import { dbGet } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
  }

  const unreadCount =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0`,
      [user.userId]
    )?.cnt ?? 0;

  const certCount =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM certificates WHERE user_id = ? AND status = 'active'`,
      [user.userId]
    )?.cnt ?? 0;

  return NextResponse.json({
    authenticated: true,
    user: {
      ...user,
      unreadNotifications: unreadCount,
      certificatesCount: certCount,
      rank: getLearnerRank(user.totalXp, certCount > 0),
    },
  });
}
