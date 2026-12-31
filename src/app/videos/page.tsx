import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { EPACK_VIDEO_SERIES } from "@/lib/videos/series-catalog";
import { hasDraftVideoEpisodes } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner } from "@/components/ui/Primitives";
import { VideoSeriesClient, type SeriesEpisodeView } from "@/components/video/VideoSeriesClient";

export default async function VideoSeriesPage({
  searchParams,
}: {
  searchParams: Promise<{ ep?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { ep } = await searchParams;

  const dbVideos = dbAll<{
    id: string;
    lesson_id: string | null;
    title: string;
    description: string;
    duration_seconds: number;
    subtitle_vtt_path: string | null;
    min_watch_percent: number;
    lesson_title: string | null;
    course_title: string | null;
    course_slug: string | null;
  }>(
    `SELECT v.id, v.lesson_id, v.title, v.description, v.duration_seconds,
            v.subtitle_vtt_path, v.min_watch_percent,
            l.title as lesson_title, c.title as course_title, c.slug as course_slug
     FROM videos v
     LEFT JOIN lessons l ON l.id = v.lesson_id
     LEFT JOIN courses c ON c.id = l.course_id
     ORDER BY v.id ASC`
  );

  const progressRows = dbAll<{
    video_id: string;
    last_position_seconds: number;
    watched_percent: number;
    is_completed: number;
  }>(
    `SELECT video_id, last_position_seconds, watched_percent, is_completed
     FROM video_progress WHERE user_id = ?`,
    [user.userId]
  );

  const dbById = new Map(dbVideos.map((v) => [v.id, v]));
  const progById = new Map(progressRows.map((p) => [p.video_id, p]));

  const episodes: SeriesEpisodeView[] = EPACK_VIDEO_SERIES.map((meta) => {
    const row = dbById.get(meta.id);
    const prog = progById.get(meta.id);
    return {
      id: meta.id,
      episodeNumber: meta.episodeNumber,
      code: meta.code,
      title: row?.title || meta.title,
      hindiTitle: meta.hindiTitle,
      englishTitle: meta.englishTitle,
      description: row?.description || meta.description,
      keyTakeaway: meta.keyTakeaway,
      approvalNote: meta.approvalNote,
      isRecordedFinal: meta.isRecordedFinal,
      durationSeconds: row?.duration_seconds || meta.durationSeconds,
      minWatchPercent: row?.min_watch_percent || meta.minWatchPercent,
      hasSubtitles: Boolean(row?.subtitle_vtt_path),
      lessonId: row?.lesson_id ?? meta.lessonId,
      lessonTitle: row?.lesson_title ?? null,
      courseTitle: row?.course_title ?? null,
      courseSlug: row?.course_slug ?? null,
      initialPosition: prog?.last_position_seconds ?? 0,
      initialWatchedPercent: prog?.watched_percent ?? 0,
      initialCompleted: Boolean(prog?.is_completed),
    };
  });

  const showVideoBanner = hasDraftVideoEpisodes();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner
          show={showVideoBanner}
          title="EPACK VIDEO SERIES GOVERNANCE"
          message="Episodes 01–02 are recorded versions; Episodes 03–14 are draft review builds pending final EPACK technical sign-off. All videos stream securely from private storage."
        />
        <VideoSeriesClient episodes={episodes} initialEpisodeId={ep} />
      </div>
    </AuthenticatedShell>
  );
}
