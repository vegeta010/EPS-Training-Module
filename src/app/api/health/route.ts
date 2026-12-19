import { NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";

export const runtime = "nodejs";

export async function GET() {
  const counts = dbGet<{ courses: number; users: number }>(
    `SELECT (SELECT COUNT(*) FROM courses) as courses, (SELECT COUNT(*) FROM users) as users`
  );
  return NextResponse.json({
    status: "ok",
    platform: "EPACK EPS Academy",
    courses: counts?.courses ?? 0,
    users: counts?.users ?? 0,
  });
}
