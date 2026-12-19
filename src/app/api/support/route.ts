import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { dbAll, dbRun, newId, nowIso } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { createNotification } from "@/lib/gamification";

export const runtime = "nodejs";

const ticketSchema = z.object({
  subject: z.string().trim().min(3).max(160),
  category: z.enum(["content", "technical", "assessment", "safety_question"]),
  message: z.string().trim().min(5).max(3000),
});

export async function POST(request: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => null);
  const parsed = ticketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please provide a clear subject and description (min 5 characters)." },
      { status: 400 }
    );
  }

  const ticketId = newId("tkt");
  const now = nowIso();
  dbRun(
    `INSERT INTO support_tickets (id, user_id, subject, category, message, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'open', ?, ?)`,
    [
      ticketId,
      auth.user.userId,
      parsed.data.subject,
      parsed.data.category,
      parsed.data.message,
      now,
      now,
    ]
  );

  // Notify trainers & training admins
  const trainers = dbAll<{ id: string }>(
    `SELECT u.id FROM users u JOIN roles r ON r.id = u.role_id WHERE r.code IN ('super_admin','training_admin','trainer') AND u.is_active = 1`
  );
  for (const t of trainers) {
    createNotification({
      userId: t.id,
      type: "system",
      title: `Trainer Escalation: ${parsed.data.subject}`,
      message: `${auth.user.fullName} (${auth.user.employeeCode}) submitted a ${parsed.data.category} inquiry.`,
      actionUrl: "/admin",
    });
  }

  return NextResponse.json({ ok: true, ticketId });
}
