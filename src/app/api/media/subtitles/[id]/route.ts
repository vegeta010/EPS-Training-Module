import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { resolveStoredMediaPath } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const video = dbGet<{ subtitle_vtt_path: string | null }>(
    `SELECT subtitle_vtt_path FROM videos WHERE id = ?`,
    [id]
  );

  if (!video?.subtitle_vtt_path) {
    return new NextResponse("WEBVTT\n\n", {
      status: 200,
      headers: { "Content-Type": "text/vtt; charset=utf-8" },
    });
  }

  const absPath = resolveStoredMediaPath(video.subtitle_vtt_path);
  if (!absPath) {
    return new NextResponse("WEBVTT\n\n", {
      status: 200,
      headers: { "Content-Type": "text/vtt; charset=utf-8" },
    });
  }

  const vtt = fs.readFileSync(absPath, "utf8");
  return new NextResponse(vtt, {
    status: 200,
    headers: {
      "Content-Type": "text/vtt; charset=utf-8",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
