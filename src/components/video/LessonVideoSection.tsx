"use client";

import React, { useState } from "react";
import { CheckCircle2, PlayCircle, Film } from "lucide-react";
import { VideoLessonPlayer } from "@/components/video/VideoLessonPlayer";

export interface LessonVideoItem {
  id: string;
  title: string;
  description: string;
  durationSeconds: number;
  hasSubtitles: boolean;
  requiredPercent: number;
  initialPosition: number;
  initialWatchedPercent: number;
  initialCompleted: boolean;
  keyTakeaway?: string | null;
  approvalNote?: string | null;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function LessonVideoSection({
  videos,
  courseTitle,
  nextActivitySlug,
  nextLessonId,
}: {
  videos: LessonVideoItem[];
  courseTitle: string;
  nextActivitySlug?: string | null;
  nextLessonId?: string | null;
}) {
  const [activeId, setActiveId] = useState(videos[0]?.id || "");
  const active = videos.find((v) => v.id === activeId) || videos[0];
  if (!active) return null;

  return (
    <div className="space-y-4">
      {videos.length > 1 && (
        <div className="panel-surface rounded-2xl p-4 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF] flex items-center gap-1.5">
              <Film className="h-3.5 w-3.5" /> Lesson Video Episodes ({videos.length})
            </span>
            <span className="text-[11px] text-[#AAB6C6]">Select an episode to watch</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {videos.map((v) => {
              const selected = v.id === active.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setActiveId(v.id)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    selected
                      ? "border-[#41D9FF] bg-[#246BFD]/20 text-white"
                      : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:border-[#41D9FF]/45 hover:text-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-semibold leading-snug">{v.title}</span>
                    {v.initialCompleted ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25C481]" />
                    ) : (
                      <PlayCircle className="h-4 w-4 shrink-0 text-[#41D9FF]" />
                    )}
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-[#AAB6C6]">
                    {formatDuration(v.durationSeconds)} • {v.initialWatchedPercent}% watched
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <VideoLessonPlayer
        key={active.id}
        videoId={active.id}
        lessonTitle={active.title}
        courseTitle={courseTitle}
        durationSeconds={active.durationSeconds}
        initialPosition={active.initialPosition}
        initialWatchedPercent={active.initialWatchedPercent}
        initialCompleted={active.initialCompleted}
        requiredPercent={active.requiredPercent}
        hasSubtitles={active.hasSubtitles}
        nextActivitySlug={nextActivitySlug}
        nextLessonId={nextLessonId}
      />

      {active.keyTakeaway && (
        <div className="rounded-xl border border-[#41D9FF]/25 bg-[#0B1220] px-4 py-3 text-xs space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#41D9FF]">
              इस वीडियो की सीख (Episode Key Takeaway)
            </span>
            {active.approvalNote && (
              <span className="font-mono text-[10px] text-[#FFB547]">{active.approvalNote}</span>
            )}
          </div>
          <p className="text-[#F5F7FA] leading-relaxed">{active.keyTakeaway}</p>
        </div>
      )}
    </div>
  );
}
