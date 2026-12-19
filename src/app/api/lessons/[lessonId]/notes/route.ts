import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";

export const runtime = "nodejs";

const schema = z.object({ content: z.string().max(10000) });

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ lessonId: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { lessonId } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid note content." }, { status: 400 });
  }

  const existing = dbGet<{ id: string }>(
    `SELECT id FROM lesson_notes WHERE user_id = ? AND lesson_id = ?`,
    [auth.user.userId, lessonId]
  );

  const now = nowIso();
  if (existing) {
    dbRun(`UPDATE lesson_notes SET content = ?, updated_at = ? WHERE id = ?`, [
      parsed.data.content,
      now,
      existing.id,
    ]);
  } else {
    dbRun(
      `INSERT INTO lesson_notes (id, user_id, lesson_id, content, updated_at) VALUES (?, ?, ?, ?, ?)`,
      [newId("note"), auth.user.userId, lessonId, parsed.data.content, now]
    );
  }

  return NextResponse.json({ ok: true, updatedAt: now });
}
