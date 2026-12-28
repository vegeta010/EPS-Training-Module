"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  PlayCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Film,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { VideoLessonPlayer } from "@/components/video/VideoLessonPlayer";

export interface SeriesEpisodeView {
  id: string;
  episodeNumber: number;
  code: string;
  title: string;
  hindiTitle: string;
  englishTitle: string;
  description: string;
  keyTakeaway: string;
  approvalNote: string;
  isRecordedFinal: boolean;
  durationSeconds: number;
  minWatchPercent: number;
  hasSubtitles: boolean;
  lessonId: string | null;
  lessonTitle: string | null;
  courseTitle: string | null;
  courseSlug: string | null;
  initialPosition: number;
  initialWatchedPercent: number;
  initialCompleted: boolean;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VideoSeriesClient({
  episodes,
  initialEpisodeId,
}: {
  episodes: SeriesEpisodeView[];
  initialEpisodeId?: string;
}) {
  const defaultIdx = Math.max(
    0,
    episodes.findIndex((e) => e.id === initialEpisodeId)
  );
  const [activeIdx, setActiveIdx] = useState(defaultIdx);

  const active = episodes[activeIdx] || episodes[0];
  if (!active) return null;

  const completedCount = episodes.filter((e) => e.initialCompleted).length;
  const overallPct = episodes.length
    ? Math.round((completedCount / episodes.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Series Progress Header */}
      <div className="panel-surface rounded-2xl p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF] flex items-center gap-1.5">
            <Film className="h-3.5 w-3.5" /> EPACK EPS BEGINNER ANIMATED SERIES (HINDI • 14 EPISODES)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA]">
            Sharma-ji &amp; Priya — Complete EPS Video Series
          </h1>
          <p className="text-xs text-[#AAB6C6] max-w-2xl">
            Watch all 14 structured episodes in sequential order (EP01–EP14). Watch progress syncs
            automatically with your paired curriculum lessons and XP rewards.
          </p>
        </div>

        <div className="min-w-[200px] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[#AAB6C6]">Series Progress</span>
            <span className="text-[#41D9FF] font-bold">
              {completedCount}/{episodes.length} ({overallPct}%)
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#25C481] transition-all"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Player + Sequential 14-Episode Playlist */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <VideoLessonPlayer
            key={active.id}
            videoId={active.id}
            lessonTitle={active.title}
            courseTitle={active.courseTitle || "EPACK EPS Beginner Series"}
            durationSeconds={active.durationSeconds}
            initialPosition={active.initialPosition}
            initialWatchedPercent={active.initialWatchedPercent}
            initialCompleted={active.initialCompleted}
            requiredPercent={active.minWatchPercent}
            hasSubtitles={active.hasSubtitles}
            nextLessonId={active.lessonId}
          />

          {/* Active Episode Details & Takeaway */}
          <div className="panel-surface rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[#41D9FF]/35 bg-[#246BFD]/20 px-2.5 py-0.5 font-mono text-xs font-bold text-[#41D9FF]">
                  {active.code} / 14
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#AAB6C6]">
                  <Clock className="h-3.5 w-3.5 text-[#41D9FF]" />
                  {formatDuration(active.durationSeconds)}
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                  active.isRecordedFinal
                    ? "border-[#25C481]/40 bg-[#25C481]/12 text-[#25C481]"
                    : "border-[#FFB547]/40 bg-[#FFB547]/12 text-[#FFB547]"
                }`}
              >
                {!active.isRecordedFinal && <AlertTriangle className="h-3 w-3" />}
                {active.approvalNote}
              </span>
            </div>

            <div>
              <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
                {active.hindiTitle}
              </h2>
              <p className="text-xs font-medium text-[#41D9FF] mt-0.5">{active.englishTitle}</p>
              <p className="text-xs sm:text-sm text-[#AAB6C6] mt-2 leading-relaxed">
                {active.description}
              </p>
            </div>

            <div className="rounded-xl border border-[#25C481]/30 bg-[#25C481]/[0.07] p-4 space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#25C481]">
                इस वीडियो की सीख (Episode Key Takeaway)
              </p>
              <p className="text-xs sm:text-sm text-[#F5F7FA] leading-relaxed">
                {active.keyTakeaway}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#101827] px-3.5 py-2 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/45 disabled:opacity-35"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Previous Episode
                </button>
                <button
                  type="button"
                  disabled={activeIdx >= episodes.length - 1}
                  onClick={() => setActiveIdx((i) => Math.min(episodes.length - 1, i + 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-35"
                >
                  Next Episode <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {active.lessonId && (
                <Link
                  href={`/lessons/${active.lessonId}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#41D9FF]/40 bg-[#141F30] px-4 py-2 text-xs font-semibold text-[#41D9FF] hover:bg-[#1B2B44]"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Open Paired Lesson
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Right Rail: Sequential Playlist EP01–EP14 */}
        <div className="lg:col-span-4 panel-surface rounded-2xl overflow-hidden">
          <div className="border-b border-white/10 bg-[#101827] px-4 py-3 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider font-mono text-[#41D9FF]">
              Playlist — Episodes 01 to 14
            </h2>
            <span className="font-mono text-[10px] text-[#AAB6C6]">1080p HD</span>
          </div>

          <div className="divide-y divide-white/[0.06] max-h-[680px] overflow-y-auto">
            {episodes.map((ep, idx) => {
              const isCurrent = idx === activeIdx;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`w-full text-left px-4 py-3.5 transition-colors flex items-start gap-3 ${
                    isCurrent
                      ? "bg-[#246BFD]/20 border-l-2 border-l-[#41D9FF]"
                      : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-bold mt-0.5 ${
                      ep.initialCompleted
                        ? "bg-[#25C481]/20 text-[#25C481]"
                        : isCurrent
                          ? "bg-[#246BFD] text-white"
                          : "bg-[#141F30] text-[#41D9FF]"
                    }`}
                  >
                    {ep.initialCompleted ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : isCurrent ? (
                      <PlayCircle className="h-4 w-4" />
                    ) : (
                      String(ep.episodeNumber).padStart(2, "0")
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold leading-snug ${
                        isCurrent ? "text-white" : "text-[#F5F7FA]"
                      }`}
                    >
                      {ep.code}: {ep.hindiTitle}
                    </p>
                    <p className="text-[11px] text-[#AAB6C6] truncate mt-0.5">{ep.englishTitle}</p>
                    <div className="mt-1 flex items-center gap-2 font-mono text-[10px] text-[#AAB6C6]">
                      <span>{formatDuration(ep.durationSeconds)}</span>
                      <span>•</span>
                      <span
                        className={
                          ep.initialCompleted
                            ? "text-[#25C481]"
                            : ep.initialWatchedPercent > 0
                              ? "text-[#41D9FF]"
                              : ""
                        }
                      >
                        {ep.initialCompleted
                          ? "Completed"
                          : ep.initialWatchedPercent > 0
                            ? `${ep.initialWatchedPercent}% watched`
                            : "Not started"}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
