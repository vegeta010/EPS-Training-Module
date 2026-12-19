import React from "react";
import { dbAll } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { VideoLibraryClient } from "@/components/admin/VideoLibraryClient";

export default async function AdminVideosPage() {
  const videos = dbAll<{
    id: string;
    title: string;
    description: string;
    lesson_title: string | null;
    file_size_bytes: number;
    duration_seconds: number;
    min_watch_percent: number;
    subtitle_vtt_path: string | null;
  }>(
    `SELECT v.id, v.title, v.description, l.title as lesson_title,
            v.file_size_bytes, v.duration_seconds, v.min_watch_percent, v.subtitle_vtt_path
     FROM videos v
     LEFT JOIN lessons l ON l.id = v.lesson_id
     ORDER BY v.created_at DESC`
  );

  const lessons = dbAll<{ id: string; title: string }>(
    `SELECT id, title FROM lessons ORDER BY course_id ASC, sequence_order ASC`
  );

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin", "training_admin", "trainer"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            PRIVATE MEDIA & SUBTITLE MANAGEMENT
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Video & Content Upload Studio
          </h1>
        </div>
        <VideoLibraryClient videos={videos} lessons={lessons} />
      </div>
    </AuthenticatedShell>
  );
}
