"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Subtitles,
  RotateCcw,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from "lucide-react";

interface VideoPlayerProps {
  videoId: string;
  lessonTitle: string;
  courseTitle: string;
  durationSeconds: number;
  initialPosition: number;
  initialWatchedPercent: number;
  initialCompleted: boolean;
  requiredPercent: number;
  hasSubtitles: boolean;
  nextActivitySlug?: string | null;
  nextLessonId?: string | null;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VideoLessonPlayer({
  videoId,
  lessonTitle,
  courseTitle,
  durationSeconds,
  initialPosition,
  initialWatchedPercent,
  initialCompleted,
  requiredPercent,
  hasSubtitles,
  nextActivitySlug,
  nextLessonId,
}: VideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastReportedTimeRef = useRef<number>(initialPosition);
  const lastTickTimeRef = useRef<number>(initialPosition);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(initialPosition);
  const [duration, setDuration] = useState(durationSeconds);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [speed, setSpeed] = useState(1);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [watchedPercent, setWatchedPercent] = useState(initialWatchedPercent);
  const [completed, setCompleted] = useState(initialCompleted);
  const [justCompletedXp, setJustCompletedXp] = useState<number | null>(null);
  const [showCompleteBanner, setShowCompleteBanner] = useState(initialCompleted);
  const [videoError, setVideoError] = useState<string | null>(null);

  async function reportProgress(
    pos: number,
    dur: number,
    segStart?: number,
    segEnd?: number
  ) {
    if (!Number.isFinite(dur) || dur <= 0) return;
    try {
      const res = await fetch(`/api/videos/${videoId}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentTime: pos,
          duration: dur,
          watchedSegment:
            segStart !== undefined && segEnd !== undefined && segEnd > segStart
              ? [segStart, segEnd]
              : undefined,
        }),
      });
      if (!res.ok) return;
      const data = await res.json();
      if (typeof data.watchedPercent === "number") {
        setWatchedPercent(data.watchedPercent);
      }
      if (data.isCompleted) {
        setCompleted(true);
        setShowCompleteBanner(true);
      }
      if (data.newlyCompleted && data.xpAwarded > 0) {
        setJustCompletedXp(data.xpAwarded);
      }
    } catch {
      // Non-blocking retry on next heartbeat
    }
  }

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onLoaded = () => {
      if (Number.isFinite(v.duration) && v.duration > 0) {
        setDuration(v.duration);
      }
      if (initialPosition > 1 && initialPosition < (v.duration || durationSeconds) - 1) {
        v.currentTime = initialPosition;
        lastTickTimeRef.current = initialPosition;
        lastReportedTimeRef.current = initialPosition;
      }
      if (v.textTracks.length > 0) {
        v.textTracks[0].mode = captionsOn ? "showing" : "hidden";
      }
    };
    v.addEventListener("loadedmetadata", onLoaded);
    return () => v.removeEventListener("loadedmetadata", onLoaded);
  }, [initialPosition, durationSeconds, captionsOn]);

  // Toggle WebVTT subtitle track
  useEffect(() => {
    const v = videoRef.current;
    if (!v || v.textTracks.length === 0) return;
    v.textTracks[0].mode = captionsOn ? "showing" : "hidden";
  }, [captionsOn]);

  // Keyboard shortcuts when player is focused
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      const v = videoRef.current;
      if (!v) return;
      if (e.code === "Space" && containerRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight" && containerRef.current?.contains(document.activeElement)) {
        v.currentTime = Math.min(v.duration || duration, v.currentTime + 5);
      } else if (e.key === "ArrowLeft" && containerRef.current?.contains(document.activeElement)) {
        v.currentTime = Math.max(0, v.currentTime - 5);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [duration]);

  function togglePlay() {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }

  function handleTimeUpdate() {
    const v = videoRef.current;
    if (!v) return;
    const nowPos = v.currentTime;
    const prevTick = lastTickTimeRef.current;
    setCurrentTime(nowPos);

    // Detect continuous forward playback (not a seek jump)
    const delta = nowPos - prevTick;
    if (delta > 0 && delta <= 2.5) {
      if (nowPos - lastReportedTimeRef.current >= 2.5) {
        const segStart = lastReportedTimeRef.current;
        lastReportedTimeRef.current = nowPos;
        reportProgress(nowPos, v.duration || duration, segStart, nowPos);
      }
    } else if (Math.abs(delta) > 2.5) {
      // User seeked; reset segment anchor without crediting skipped range
      lastReportedTimeRef.current = nowPos;
    }
    lastTickTimeRef.current = nowPos;
  }

  function handleEnded() {
    const v = videoRef.current;
    setPlaying(false);
    if (!v) return;
    const dur = v.duration || duration;
    const segStart = Math.max(0, Math.min(lastReportedTimeRef.current, dur));
    if (dur - segStart <= 14) {
      reportProgress(dur, dur, segStart, dur);
    } else {
      reportProgress(dur, dur);
    }
  }

  function handleSeek(e: React.ChangeEvent<HTMLInputElement>) {
    const v = videoRef.current;
    if (!v) return;
    const next = parseFloat(e.target.value);
    v.currentTime = next;
    setCurrentTime(next);
    lastTickTimeRef.current = next;
    lastReportedTimeRef.current = next;
  }

  function cycleSpeed() {
    const speeds = [0.75, 1, 1.25, 1.5, 2];
    const next = speeds[(speeds.indexOf(speed) + 1) % speeds.length];
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  }

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current.requestFullscreen().catch(() => {});
    }
  }

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        tabIndex={0}
        className="overflow-hidden rounded-2xl border border-[#41D9FF]/20 bg-[#05080F] shadow-2xl focus:outline-none focus:ring-2 focus:ring-[#41D9FF]/40"
      >
        {/* Top telemetry header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0B111C] px-4 py-2.5 text-xs">
          <div className="min-w-0">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#41D9FF]">
              {courseTitle}
            </span>
            <p className="truncate font-semibold text-[#F5F7FA]">{lessonTitle}</p>
          </div>
          <div className="flex items-center gap-2.5 font-mono text-[11px]">
            <span className="text-[#AAB6C6]">
              Watched:{" "}
              <strong className={completed ? "text-[#25C481]" : "text-[#41D9FF]"}>
                {watchedPercent}%
              </strong>{" "}
              (Req. {requiredPercent}%)
            </span>
            {completed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[#25C481]/40 bg-[#25C481]/15 px-2.5 py-0.5 text-[10px] text-[#25C481]">
                <CheckCircle2 className="h-3 w-3" /> VERIFIED
              </span>
            )}
          </div>
        </div>

        {/* Video Viewport */}
        <div className="relative aspect-video bg-black group">
          <video
            ref={videoRef}
            src={`/api/media/videos/${videoId}`}
            className="h-full w-full object-contain"
            playsInline
            preload="metadata"
            onClick={togglePlay}
            onPlay={() => {
              setVideoError(null);
              setPlaying(true);
            }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={handleTimeUpdate}
            onEnded={handleEnded}
            onError={() =>
              setVideoError(
                "Video stream is unavailable right now. On Netlify, confirm all 14 MP4s are uploaded to your private Supabase Storage bucket and NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set."
              )
            }
          >
            {hasSubtitles && (
              <track
                kind="subtitles"
                src={`/api/media/subtitles/${videoId}`}
                srcLang="en"
                label="English Captions"
                default
              />
            )}
          </video>

          {videoError && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#070B12]/90 p-6 text-center">
              <p className="max-w-md rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/10 px-4 py-3 text-xs leading-relaxed text-[#FFB547]">
                {videoError}
              </p>
            </div>
          )}

          {!playing && !videoError && (
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Play video"
              className="absolute inset-0 flex items-center justify-center bg-black/30 transition-opacity hover:bg-black/20"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#246BFD] text-white shadow-[0_0_32px_rgba(36,107,253,0.6)]">
                <Play className="h-7 w-7 fill-white ml-1" />
              </span>
            </button>
          )}
        </div>

        {/* Custom Industrial Control Bar */}
        <div className="bg-[#0B111C] border-t border-white/[0.08] px-4 py-3 space-y-2.5">
          {/* Seek bar */}
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] text-[#AAB6C6] w-10">
              {formatTime(currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(1, duration)}
              step={0.2}
              value={Math.min(currentTime, duration)}
              onChange={handleSeek}
              aria-label="Video playback position"
              className="flex-1 accent-[#41D9FF] cursor-pointer"
            />
            <span className="font-mono text-[11px] text-[#AAB6C6] w-10 text-right">
              {formatTime(duration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#246BFD] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
              >
                {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playing ? "Pause" : "Play"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = 0;
                    lastTickTimeRef.current = 0;
                    lastReportedTimeRef.current = 0;
                  }
                }}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-[#AAB6C6] hover:text-white"
                title="Replay from start"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>

              <div className="flex items-center gap-1.5 pl-2">
                <button
                  type="button"
                  onClick={() => {
                    const next = !muted;
                    setMuted(next);
                    if (videoRef.current) videoRef.current.muted = next;
                  }}
                  className="text-[#AAB6C6] hover:text-white"
                  aria-label="Toggle mute"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setVolume(val);
                    setMuted(val === 0);
                    if (videoRef.current) {
                      videoRef.current.volume = val;
                      videoRef.current.muted = val === 0;
                    }
                  }}
                  aria-label="Volume"
                  className="w-20 accent-[#41D9FF]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={cycleSpeed}
                className="rounded-lg border border-white/10 bg-[#141F30] px-2.5 py-1 font-mono text-[11px] text-[#F5F7FA] hover:border-[#41D9FF]/40"
                title="Playback speed"
              >
                {speed}x
              </button>
              {hasSubtitles && (
                <button
                  type="button"
                  onClick={() => setCaptionsOn((c) => !c)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    captionsOn
                      ? "border-[#41D9FF]/50 bg-[#41D9FF]/15 text-[#41D9FF]"
                      : "border-white/10 bg-[#141F30] text-[#AAB6C6]"
                  }`}
                >
                  <Subtitles className="h-3.5 w-3.5" />
                  CC
                </button>
              )}
              <button
                type="button"
                onClick={toggleFullscreen}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-[#AAB6C6] hover:text-white"
                aria-label="Fullscreen"
              >
                <Maximize className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Post-Lesson Completion Celebration Banner */}
      {showCompleteBanner && (
        <div className="rounded-2xl border border-[#25C481]/40 bg-[#25C481]/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#25C481]/20 text-[#25C481]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#F5F7FA]">
                Excellent! You have completed this lesson.
              </h3>
              <p className="text-xs text-[#AAB6C6] mt-0.5">
                {justCompletedXp
                  ? `Server verified your watch progress and awarded +${justCompletedXp} XP! `
                  : "Your lesson completion is recorded. "}
                Continue into the interactive activity paired with this topic.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {nextActivitySlug && (
              <Link
                href={`/activities/${nextActivitySlug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#25C481] px-4 py-2.5 text-xs font-bold text-[#070B12] hover:bg-[#20B073]"
              >
                Launch Interactive Activity
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            {nextLessonId && (
              <Link
                href={`/lessons/${nextLessonId}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#141F30] px-4 py-2.5 text-xs font-semibold text-[#F5F7FA] hover:border-[#41D9FF]/50"
              >
                Next Lesson
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
