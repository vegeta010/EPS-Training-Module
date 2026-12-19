import fs from "node:fs";
import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { resolveStoredMediaPath } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const video = dbGet<{
    id: string;
    file_path: string;
    mime_type: string;
  }>(`SELECT id, file_path, mime_type FROM videos WHERE id = ?`, [id]);

  if (!video) {
    return NextResponse.json({ error: "Video not found." }, { status: 404 });
  }

  const absPath = resolveStoredMediaPath(video.file_path);
  if (!absPath) {
    return NextResponse.json(
      { error: "Training video file unavailable on storage." },
      { status: 404 }
    );
  }

  const stat = fs.statSync(absPath);
  const fileSize = stat.size;
  const range = request.headers.get("range");

  if (range) {
    const match = /bytes=(\d*)-(\d*)/.exec(range);
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}` },
      });
    }
    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2]
      ? Math.min(parseInt(match[2], 10), fileSize - 1)
      : Math.min(start + 1024 * 1024 - 1, fileSize - 1);

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const fd = fs.openSync(absPath, "r");
    const buffer = Buffer.alloc(chunkSize);
    fs.readSync(fd, buffer, 0, chunkSize, start);
    fs.closeSync(fd);

    return new NextResponse(buffer, {
      status: 206,
      headers: {
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunkSize),
        "Content-Type": video.mime_type || "video/mp4",
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  const fileBuffer = fs.readFileSync(absPath);
  return new NextResponse(fileBuffer, {
    status: 200,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(fileSize),
      "Content-Type": video.mime_type || "video/mp4",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
