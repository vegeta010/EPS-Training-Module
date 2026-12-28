import fs from "node:fs";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { resolveStoredMediaPath } from "@/lib/storage";
import {
  createSupabaseSignedVideoUrl,
  getSupabaseObjectPathForStoredPath,
  isSupabaseStorageConfigured,
} from "@/lib/supabase-storage";

export const runtime = "nodejs";

const DEFAULT_RANGE_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB per open-ended range chunk

function toWebStream(stream: fs.ReadStream): ReadableStream<Uint8Array> {
  return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
}

async function maybeRedirectToSupabase(
  video: { file_path: string },
  isHead: boolean
): Promise<NextResponse | null> {
  const objectPath = getSupabaseObjectPathForStoredPath(video.file_path);
  if (!objectPath) return null;

  if (!isSupabaseStorageConfigured()) {
    if (video.file_path.startsWith("supabase://")) {
      return isHead
        ? new NextResponse(null, { status: 503 })
        : NextResponse.json(
            { error: "Supabase Storage is not configured on this server." },
            { status: 503 }
          );
    }
    return null;
  }

  const result = await createSupabaseSignedVideoUrl(objectPath);
  if ("error" in result) {
    return isHead
      ? new NextResponse(null, { status: result.status })
      : NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.redirect(result.url, {
    status: 302,
    headers: {
      "Cache-Control": "private, no-store",
    },
  });
}

export async function HEAD(
  _request: NextRequest,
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
    return new NextResponse(null, { status: 404 });
  }

  if (video.file_path.startsWith("supabase://")) {
    const supabaseRes = await maybeRedirectToSupabase(video, true);
    if (supabaseRes) return supabaseRes;
  }

  const absPath = resolveStoredMediaPath(video.file_path);
  if (!absPath) {
    const supabaseRes = await maybeRedirectToSupabase(video, true);
    if (supabaseRes) return supabaseRes;
    return new NextResponse(null, { status: 404 });
  }

  const stat = fs.statSync(absPath);
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(stat.size),
      "Content-Type": video.mime_type || "video/mp4",
      "Cache-Control": "private, max-age=3600",
    },
  });
}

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

  if (video.file_path.startsWith("supabase://")) {
    const supabaseRes = await maybeRedirectToSupabase(video, false);
    if (supabaseRes) return supabaseRes;
  }

  const absPath = resolveStoredMediaPath(video.file_path);
  if (!absPath) {
    const supabaseRes = await maybeRedirectToSupabase(video, false);
    if (supabaseRes) return supabaseRes;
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
      : Math.min(start + DEFAULT_RANGE_CHUNK_BYTES - 1, fileSize - 1);

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${fileSize}` },
      });
    }

    const chunkSize = end - start + 1;
    const stream = fs.createReadStream(absPath, { start, end });

    return new NextResponse(toWebStream(stream), {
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

  const fullStream = fs.createReadStream(absPath);
  return new NextResponse(toWebStream(fullStream), {
    status: 200,
    headers: {
      "Accept-Ranges": "bytes",
      "Content-Length": String(fileSize),
      "Content-Type": video.mime_type || "video/mp4",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
