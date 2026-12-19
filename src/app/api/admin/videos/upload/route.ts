import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbRun, newId, nowIso } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";
import { getWritableUploadTarget } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200 MB
const MAX_SUBTITLE_BYTES = 2 * 1024 * 1024; // 2 MB

function convertSrtToVtt(srt: string): string {
  const clean = srt.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  const converted = clean.replace(
    /(\d{2}:\d{2}:\d{2}),(\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}),(\d{3})/g,
    "$1.$2 --> $3.$4"
  );
  return `WEBVTT\n\n${converted}\n`;
}

export async function POST(request: NextRequest) {
  const auth = await requireApiRole(["super_admin", "training_admin", "trainer"]);
  if (auth.error) return auth.error;

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: "Invalid multipart form data." }, { status: 400 });
  }

  const title = String(form.get("title") || "").trim();
  const description = String(form.get("description") || "").trim();
  const lessonId = String(form.get("lessonId") || "").trim() || null;
  const minWatchPercent = Math.max(
    10,
    Math.min(100, parseInt(String(form.get("minWatchPercent") || "80"), 10) || 80)
  );
  const requireUninterrupted = String(form.get("requireUninterrupted") || "false") === "true" ? 1 : 0;
  const durationSeconds = Math.max(
    5,
    parseInt(String(form.get("durationSeconds") || "60"), 10) || 60
  );

  const videoFile = form.get("video");
  const subtitleFile = form.get("subtitle");

  if (!title || !(videoFile instanceof File)) {
    return NextResponse.json(
      { error: "Video title and MP4 file are required." },
      { status: 400 }
    );
  }

  const ext = path.extname(videoFile.name).toLowerCase();
  if (ext !== ".mp4" || (videoFile.type && !videoFile.type.includes("mp4"))) {
    return NextResponse.json(
      { error: "Only MP4 video files (.mp4) are accepted." },
      { status: 400 }
    );
  }
  if (videoFile.size <= 0 || videoFile.size > MAX_VIDEO_BYTES) {
    return NextResponse.json(
      { error: "Video file size must be between 1 byte and 200 MB." },
      { status: 400 }
    );
  }

  const videoId = newId("vid");
  const videoTarget = getWritableUploadTarget("videos", `${videoId}.mp4`);
  const relVideoPath = videoTarget.storedPath;
  const videoBuffer = Buffer.from(await videoFile.arrayBuffer());
  fs.writeFileSync(videoTarget.absPath, videoBuffer);

  let relSubPath: string | null = null;
  if (subtitleFile instanceof File && subtitleFile.size > 0) {
    const subExt = path.extname(subtitleFile.name).toLowerCase();
    if (![".vtt", ".srt"].includes(subExt) || subtitleFile.size > MAX_SUBTITLE_BYTES) {
      return NextResponse.json(
        { error: "Subtitles must be .vtt or .srt under 2 MB." },
        { status: 400 }
      );
    }
    const rawSub = await subtitleFile.text();
    const vttContent = subExt === ".srt" ? convertSrtToVtt(rawSub) : rawSub;
    const subTarget = getWritableUploadTarget("subtitles", `${videoId}.vtt`);
    relSubPath = subTarget.storedPath;
    fs.writeFileSync(subTarget.absPath, vttContent, "utf8");
  }

  const now = nowIso();
  // If replacing a lesson's existing video, unlink previous video smoothly without breaking historical completions
  if (lessonId) {
    dbRun(`UPDATE videos SET lesson_id = NULL, updated_at = ? WHERE lesson_id = ?`, [
      now,
      lessonId,
    ]);
    dbRun(
      `UPDATE lessons SET completion_criteria_json = ?, updated_at = ? WHERE id = ?`,
      [JSON.stringify({ require_video: true, min_watch_percent: minWatchPercent }), now, lessonId]
    );
  }

  dbRun(
    `INSERT INTO videos (id, lesson_id, title, description, file_path, mime_type, file_size_bytes, duration_seconds, subtitle_vtt_path, thumbnail_key, min_watch_percent, require_uninterrupted, uploaded_by, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'video/mp4', ?, ?, ?, 'factory_floor', ?, ?, ?, ?, ?)`,
    [
      videoId,
      lessonId,
      title,
      description,
      relVideoPath,
      videoFile.size,
      durationSeconds,
      relSubPath,
      minWatchPercent,
      requireUninterrupted,
      auth.user.userId,
      now,
      now,
    ]
  );

  logAudit({
    actorUserId: auth.user.userId,
    action: "VIDEO_UPLOADED",
    entityType: "video",
    entityId: videoId,
    metadata: { title, lessonId, bytes: videoFile.size, hasSubtitles: Boolean(relSubPath) },
    ipAddress: getClientIp(request),
  });

  return NextResponse.json({ ok: true, videoId }, { status: 201 });
}
