import { NextResponse } from "next/server";
import { dbRun, nowIso } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { awardXp, unlockBadge } from "@/lib/gamification";

export const runtime = "nodejs";

export async function POST() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  dbRun(
    `UPDATE employees SET onboarding_completed = 1, updated_at = ? WHERE user_id = ?`,
    [nowIso(), auth.user.userId]
  );

  const xp = awardXp({
    userId: auth.user.userId,
    amount: 50,
    sourceType: "onboarding",
    sourceId: "onboarding_complete",
    description: "Completed EPACK EPS Academy Onboarding",
    idempotencyKey: `onboarding_complete:${auth.user.userId}`,
  });

  unlockBadge(auth.user.userId, "first_step");

  return NextResponse.json({
    ok: true,
    xpAwarded: xp.amount,
    totalXp: xp.totalXp,
  });
}
