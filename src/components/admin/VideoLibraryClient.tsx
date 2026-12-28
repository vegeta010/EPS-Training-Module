"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Video, CheckCircle2, Subtitles } from "lucide-react";

interface VideoRow {
  id: string;
  title: string;
  description: string;
  lesson_title: string | null;
  file_size_bytes: number;
  duration_seconds: number;
  min_watch_percent: number;
  subtitle_vtt_path: string | null;
}

export function VideoLibraryClient({
  videos,
  lessons,
}: {
  videos: VideoRow[];
  lessons: Array<{ id: string; title: string }>;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [lessonId, setLessonId] = useState(lessons[0]?.id || "");
  const [minWatchPercent, setMinWatchPercent] = useState(80);
  const [durationSeconds, setDurationSeconds] = useState(120);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [subtitleFile, setSubtitleFile] = useState<File | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(videos[0]?.id || null);
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!videoFile) return;
    setUploading(true);
    setStatus(null);

    const fd = new FormData();
    fd.append("title", title);
    fd.append("description", description);
    fd.append("lessonId", lessonId);
    fd.append("minWatchPercent", String(minWatchPercent));
    fd.append("durationSeconds", String(durationSeconds));
    fd.append("video", videoFile);
    if (subtitleFile) fd.append("subtitle", subtitleFile);

    const res = await fetch("/api/admin/videos/upload", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) {
      setStatus(`Video uploaded cleanly to private storage (${data.videoId}) and attached to lesson.`);
      setTitle("");
      setDescription("");
      setVideoFile(null);
      setSubtitleFile(null);
      setPreviewId(data.videoId);
      router.refresh();
    } else {
      setStatus(data.error || "Upload failed.");
    }
    setUploading(false);
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      <form onSubmit={handleUpload} className="lg:col-span-5 panel-surface rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
          <Upload className="h-4 w-4 text-[#41D9FF]" /> Upload / Replace Lesson MP4 Video
        </h2>
        <p className="text-xs text-[#AAB6C6]">
          Files are stored in private server storage (never public) and streamed only to authenticated
          employees. SRT files are automatically converted to WebVTT captions.
        </p>

        <input
          required
          placeholder="Video Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
        />
        <textarea
          rows={2}
          placeholder="Video description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
        />
        <div>
          <label className="block text-[11px] text-[#AAB6C6] mb-1">Attach / Replace Video for Lesson</label>
          <select
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
          >
            <option value="">Unassigned (Library Only)</option>
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#AAB6C6] mb-1">Min Watch %</label>
            <input
              type="number"
              min={10}
              max={100}
              value={minWatchPercent}
              onChange={(e) => setMinWatchPercent(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#AAB6C6] mb-1">Duration (sec)</label>
            <input
              type="number"
              min={5}
              value={durationSeconds}
              onChange={(e) => setDurationSeconds(Number(e.target.value))}
              className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-[#AAB6C6] mb-1">MP4 Video File (Max 200 MB)</label>
          <input
            type="file"
            accept=".mp4,video/mp4"
            required
            onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-2 text-xs text-[#AAB6C6]"
          />
        </div>

        <div>
          <label className="block text-[11px] text-[#AAB6C6] mb-1">Optional Subtitles (.vtt or .srt)</label>
          <input
            type="file"
            accept=".vtt,.srt"
            onChange={(e) => setSubtitleFile(e.target.files?.[0] || null)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-2 text-xs text-[#AAB6C6]"
          />
        </div>

        {status && (
          <div className="rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/10 p-3 text-xs text-[#41D9FF] flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {status}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="w-full rounded-xl bg-[#246BFD] py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-50"
        >
          {uploading ? "Uploading to Private Storage..." : "Upload Video"}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-5">
        {previewId && (
          <div className="panel-surface rounded-2xl overflow-hidden">
            <div className="border-b border-white/10 bg-[#101827] px-4 py-2.5 text-xs font-mono text-[#41D9FF]">
              AUTHENTICATED STREAM PREVIEW ({previewId})
            </div>
            <video
              key={previewId}
              src={`/api/media/videos/${previewId}`}
              controls
              className="w-full aspect-video bg-black"
            >
              <track
                kind="subtitles"
                src={`/api/media/subtitles/${previewId}`}
                srcLang="en"
                label="Captions"
                default
              />
            </video>
          </div>
        )}

        <div className="panel-surface rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
            <Video className="h-4 w-4 text-[#41D9FF]" /> Uploaded Video Library ({videos.length})
          </h2>
          <div className="space-y-2">
            {videos.map((v) => (
              <div
                key={v.id}
                className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#F5F7FA] truncate">{v.title}</p>
                  <p className="text-[11px] text-[#AAB6C6] font-mono mt-0.5">
                    {v.file_size_bytes >= 1024 * 1024
                      ? `${(v.file_size_bytes / (1024 * 1024)).toFixed(1)} MB`
                      : `${Math.round(v.file_size_bytes / 1024)} KB`}{" "}
                    • {Math.floor(v.duration_seconds / 60)}:
                    {String(v.duration_seconds % 60).padStart(2, "0")} • Req {v.min_watch_percent}% •{" "}
                    {v.lesson_title || "Unlinked"}
                    {v.subtitle_vtt_path && (
                      <span className="ml-2 inline-flex items-center gap-0.5 text-[#41D9FF]">
                        <Subtitles className="h-3 w-3" /> VTT
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewId(v.id)}
                  className="rounded-lg border border-[#41D9FF]/35 bg-[#141F30] px-3 py-1.5 text-[11px] text-[#41D9FF] shrink-0"
                >
                  Preview
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
