import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbRun, nowIso } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";

export const runtime = "nodejs";

const schema = z.object({
  preferredLanguage: z.enum(["en", "hi"]).optional(),
  reducedMotion: z.boolean().optional(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid preferences payload." }, { status: 400 });
  }

  if (parsed.data.preferredLanguage !== undefined) {
    dbRun(
      `UPDATE employees SET preferred_language = ?, updated_at = ? WHERE user_id = ?`,
      [parsed.data.preferredLanguage, nowIso(), auth.user.userId]
    );
  }
  if (parsed.data.reducedMotion !== undefined) {
    dbRun(
      `UPDATE employees SET reduced_motion = ?, updated_at = ? WHERE user_id = ?`,
      [parsed.data.reducedMotion ? 1 : 0, nowIso(), auth.user.userId]
    );
  }

  return NextResponse.json({ ok: true });
}
