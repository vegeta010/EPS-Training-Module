"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, GitBranch, Archive, CheckCircle2, FileText, ShieldAlert, Search } from "lucide-react";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  level_number: number;
  version: number;
  category: string;
  passing_score: number;
  approval_status: string;
  is_archived: number;
  lesson_count: number;
}

interface TechnicalReviewFlag {
  id: string;
  priority: string;
  scope: string;
  title: string;
  finding: string;
  source: string;
  owner: string;
  action: string;
  status: string;
}

export function CourseStudioClient({
  courses,
  departments,
  technicalReviewFlags = [],
}: {
  courses: CourseItem[];
  departments: Array<{ id: string; name: string }>;
  technicalReviewFlags?: TechnicalReviewFlag[];
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Department Specific");
  const [levelNumber, setLevelNumber] = useState(10);
  const [passingScore, setPassingScore] = useState(75);
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [flagPriorityFilter, setFlagPriorityFilter] = useState<"ALL" | "CRITICAL" | "HIGH" | "MEDIUM">("ALL");
  const [flagQuery, setFlagQuery] = useState("");

  // Add lesson / EPACK script ingestion form
  const [lessonCourseId, setLessonCourseId] = useState(courses[0]?.id || "");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonSummary, setLessonSummary] = useState("");
  const [lessonTranscript, setLessonTranscript] = useState("");
  const [lessonObjectives, setLessonObjectives] = useState("");
  const [lessonKeyPoints, setLessonKeyPoints] = useState("");

  async function createCourse(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        category,
        levelNumber,
        passingScore,
        description,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Course "${title}" created (Status: Pending EPACK Review).`);
      setTitle("");
      setDescription("");
      router.refresh();
    } else {
      setMsg(data.error || "Failed to create course.");
    }
  }

  async function createLesson(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch("/api/admin/lessons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        courseId: lessonCourseId,
        title: lessonTitle,
        summary: lessonSummary,
        transcript: lessonTranscript,
        objectives: lessonObjectives.split("\n").map((s) => s.trim()).filter(Boolean),
        keyPoints: lessonKeyPoints.split("\n").map((s) => s.trim()).filter(Boolean),
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Lesson "${lessonTitle}" added for administrator review.`);
      setLessonTitle("");
      setLessonSummary("");
      setLessonTranscript("");
      setLessonObjectives("");
      setLessonKeyPoints("");
      router.refresh();
    } else {
      setMsg(data.error || "Failed to add lesson.");
    }
  }

  async function courseAction(
    courseId: string,
    action: "bump_version" | "toggle_archive" | "update_status" | "assign_department",
    extra: Record<string, unknown> = {}
  ) {
    const res = await fetch("/api/admin/courses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, action, ...extra }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Action "${action}" completed.`);
      router.refresh();
    } else {
      setMsg(data.error || "Action failed.");
    }
  }

  const filteredFlags = technicalReviewFlags.filter((f) => {
    if (flagPriorityFilter !== "ALL" && f.priority.toUpperCase() !== flagPriorityFilter) {
      return false;
    }
    if (flagQuery.trim()) {
      const q = flagQuery.trim().toLowerCase();
      return (
        f.id.toLowerCase().includes(q) ||
        f.scope.toLowerCase().includes(q) ||
        f.title.toLowerCase().includes(q) ||
        f.finding.toLowerCase().includes(q) ||
        f.source.toLowerCase().includes(q) ||
        f.owner.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const criticalCount = technicalReviewFlags.filter((f) => f.priority === "CRITICAL").length;
  const highCount = technicalReviewFlags.filter((f) => f.priority === "HIGH").length;
  const mediumCount = technicalReviewFlags.filter((f) => f.priority === "MEDIUM").length;

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/10 px-4 py-3 text-xs text-[#41D9FF] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {msg}
        </div>
      )}

      {/* Existing Courses & Version Control */}
      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="border-b border-white/10 bg-[#101827] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#F5F7FA]">
            Course Catalog & Versioning ({courses.length})
          </h2>
        </div>
        <div className="divide-y divide-white/[0.06]">
          {courses.map((c) => (
            <div
              key={c.id}
              className="p-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[#41D9FF] font-bold">
                    LVL {String(c.level_number).padStart(2, "0")}
                  </span>
                  <span className="font-semibold text-[#F5F7FA]">{c.title}</span>
                  <span className="font-mono text-[10px] rounded bg-[#0B1220] border border-white/10 px-2 py-0.5 text-[#AAB6C6]">
                    v{c.version}.0 • {c.lesson_count} lessons
                  </span>
                  <span className="font-mono text-[10px] uppercase text-[#FFB547]">
                    {c.approval_status}
                  </span>
                  {c.is_archived ? (
                    <span className="font-mono text-[10px] text-[#FF5D68]">ARCHIVED</span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  defaultValue={c.approval_status}
                  onChange={(e) =>
                    courseAction(c.id, "update_status", { approvalStatus: e.target.value })
                  }
                  className="rounded-lg border border-white/10 bg-[#0B1220] px-2.5 py-1.5 text-[11px] text-[#F5F7FA]"
                >
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending EPACK Review</option>
                  <option value="approved">EPACK Approved</option>
                </select>

                <select
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      courseAction(c.id, "assign_department", { departmentId: e.target.value });
                      e.target.value = "";
                    }
                  }}
                  className="rounded-lg border border-white/10 bg-[#0B1220] px-2.5 py-1.5 text-[11px] text-[#AAB6C6]"
                >
                  <option value="">Assign to Dept...</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => courseAction(c.id, "bump_version")}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#41D9FF]/35 bg-[#101827] px-2.5 py-1.5 text-[11px] text-[#41D9FF] hover:bg-[#141F30]"
                >
                  <GitBranch className="h-3 w-3" /> New Version
                </button>

                <button
                  type="button"
                  onClick={() => courseAction(c.id, "toggle_archive")}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#0B1220] px-2.5 py-1.5 text-[11px] text-[#AAB6C6] hover:text-white"
                >
                  <Archive className="h-3 w-3" /> {c.is_archived ? "Restore" : "Archive"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Technical Review Register (TR-01 to TR-14) */}
      <div className="panel-surface rounded-2xl overflow-hidden border border-[#FFB547]/30">
        <div className="border-b border-white/10 bg-[#101827] px-5 py-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#FFB547]">
                EPACK GOVERNANCE &amp; TECHNICAL SIGN-OFF REGISTER
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#F5F7FA] flex items-center gap-2 mt-0.5">
                <ShieldAlert className="h-4 w-4 text-[#FFB547]" />
                Technical Review Register (TR-01 – TR-14)
              </h2>
              <p className="text-xs text-[#AAB6C6] mt-0.5">
                Resolve open QC, Production, R&amp;D, and EHS technical flags before switching
                courses from <span className="font-mono text-[#FFB547]">pending_review</span> to{" "}
                <span className="font-mono text-[#25C481]">approved</span>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
              <span className="rounded-full border border-[#FF5D68]/40 bg-[#FF5D68]/12 px-2.5 py-1 text-[#FF5D68]">
                CRITICAL: {criticalCount}
              </span>
              <span className="rounded-full border border-[#FFB547]/40 bg-[#FFB547]/12 px-2.5 py-1 text-[#FFB547]">
                HIGH: {highCount}
              </span>
              <span className="rounded-full border border-[#41D9FF]/40 bg-[#41D9FF]/12 px-2.5 py-1 text-[#41D9FF]">
                MEDIUM: {mediumCount}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-1.5">
              {(["ALL", "CRITICAL", "HIGH", "MEDIUM"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFlagPriorityFilter(p)}
                  className={`rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold transition-colors ${
                    flagPriorityFilter === p
                      ? "border-[#41D9FF] bg-[#246BFD]/25 text-[#41D9FF]"
                      : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:text-white"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="h-3.5 w-3.5 text-[#AAB6C6] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={flagQuery}
                onChange={(e) => setFlagQuery(e.target.value)}
                placeholder="Filter by ID, scope, owner, finding..."
                className="w-full rounded-lg border border-white/10 bg-[#070B12] pl-8 pr-3 py-1.5 text-xs text-[#F5F7FA] placeholder-[#AAB6C6]/50 focus:border-[#41D9FF] focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[10px] uppercase tracking-wider text-[#AAB6C6]">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Flag ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Priority</th>
                <th className="px-4 py-3 whitespace-nowrap">Scope</th>
                <th className="px-4 py-3">Finding &amp; Required Action</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 whitespace-nowrap">Owner Department</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredFlags.map((flag) => {
                const priorityStyle =
                  flag.priority === "CRITICAL"
                    ? "border-[#FF5D68]/45 bg-[#FF5D68]/15 text-[#FF5D68]"
                    : flag.priority === "HIGH"
                      ? "border-[#FFB547]/45 bg-[#FFB547]/15 text-[#FFB547]"
                      : "border-[#41D9FF]/45 bg-[#41D9FF]/15 text-[#41D9FF]";
                return (
                  <tr key={flag.id} className="hover:bg-white/[0.02] align-top">
                    <td className="px-4 py-3 font-mono font-bold text-[#F5F7FA] whitespace-nowrap">
                      {flag.id}
                      <span className="block font-normal text-[10px] text-[#FFB547] mt-0.5">
                        {flag.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold ${priorityStyle}`}
                      >
                        {flag.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#41D9FF] whitespace-nowrap">
                      {flag.scope}
                    </td>
                    <td className="px-4 py-3 space-y-1 max-w-md">
                      <p className="font-semibold text-[#F5F7FA]">{flag.title}</p>
                      <p className="text-[#AAB6C6] leading-relaxed">{flag.finding}</p>
                      <p className="text-[11px] text-[#FFB547]/90">
                        <strong>Action:</strong> {flag.action}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-[#AAB6C6] max-w-xs">
                      {flag.source}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#F5F7FA] whitespace-nowrap">
                      {flag.owner}
                    </td>
                  </tr>
                );
              })}
              {filteredFlags.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-[#AAB6C6]">
                    No technical review flags match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Course + EPACK Script Lesson Builder */}
      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={createCourse} className="panel-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <Plus className="h-4 w-4 text-[#41D9FF]" /> Create New Course
          </h2>
          <input
            required
            placeholder="Course Title (e.g. Warehouse EPS Handling SOP)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
          />
          <div className="grid grid-cols-3 gap-3">
            <input
              placeholder="Category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
            <input
              type="number"
              min={1}
              max={30}
              value={levelNumber}
              onChange={(e) => setLevelNumber(Number(e.target.value))}
              placeholder="Level #"
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={passingScore}
              onChange={(e) => setPassingScore(Number(e.target.value))}
              placeholder="Pass %"
              className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Course description and scope..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
          >
            Create Course
          </button>
        </form>

        <form onSubmit={createLesson} className="panel-surface rounded-2xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#41D9FF]" /> Add Lesson / Import Approved EPACK Script
          </h2>
          <select
            value={lessonCourseId}
            onChange={(e) => setLessonCourseId(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
          >
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                Level {c.level_number}: {c.title}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Lesson Title"
            value={lessonTitle}
            onChange={(e) => setLessonTitle(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
          />
          <input
            placeholder="Short summary"
            value={lessonSummary}
            onChange={(e) => setLessonSummary(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2 text-xs text-[#F5F7FA]"
          />
          <div className="grid sm:grid-cols-2 gap-3">
            <textarea
              rows={3}
              placeholder="Learning objectives (one per line)"
              value={lessonObjectives}
              onChange={(e) => setLessonObjectives(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
            />
            <textarea
              rows={3}
              placeholder="Key learning points (one per line)"
              value={lessonKeyPoints}
              onChange={(e) => setLessonKeyPoints(e.target.value)}
              className="rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
            />
          </div>
          <textarea
            rows={3}
            placeholder="Paste approved EPACK video script / transcript (saved as pending technical review)..."
            value={lessonTranscript}
            onChange={(e) => setLessonTranscript(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#25C481] px-5 py-2.5 text-xs font-bold text-[#070B12]"
          >
            Save Lesson for Review
          </button>
        </form>
      </div>
    </div>
  );
}
