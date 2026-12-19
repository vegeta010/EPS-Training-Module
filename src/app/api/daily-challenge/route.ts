import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiAuth } from "@/lib/auth/session";
import { awardXp } from "@/lib/gamification";

export const runtime = "nodejs";

const schema = z.object({ selectedIndex: z.number().int().min(0).max(3) });

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select an answer option." }, { status: 400 });
  }

  const correct = parsed.data.selectedIndex === 0;
  const today = new Date().toISOString().slice(0, 10);

  let xpAwarded = 0;
  if (correct) {
    const xp = awardXp({
      userId: auth.user.userId,
      amount: 25,
      sourceType: "daily_challenge",
      sourceId: today,
      description: `Daily Knowledge Reinforcement (${today})`,
      idempotencyKey: `daily_challenge:${auth.user.userId}:${today}`,
    });
    xpAwarded = xp.amount;
  }

  return NextResponse.json({
    correct,
    xpAwarded,
    explanation:
      "EPS (Expanded Polystyrene) delivers lightweight thermal insulation and shock absorption primarily because sealed closed polymer cells trap air across the foam matrix.",
  });
}
