import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  PlayCircle,
  ArrowRight,
  Layers,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, GovernanceBadge, StatusPill } from "@/components/ui/Primitives";

export default async function LearningJourneyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const courses = dbAll<{
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    level_number: number;
    category: string;
    version: number;
    estimated_minutes: number;
    passing_score: number;
    approval_status: string;
    status: string | null;
    progress_percent: number | null;
    lesson_count: number;
    completed_lessons: number;
  }>(
    `SELECT c.id, c.slug, c.title, c.subtitle, c.description, c.level_number, c.category,
            c.version, c.estimated_minutes, c.passing_score, c.approval_status,
            ee.status, ee.progress_percent,
            (SELECT COUNT(*) FROM lessons l WHERE l.course_id = c.id AND l.is_published = 1) as lesson_count,
            (SELECT COUNT(*) FROM lesson_progress lp WHERE lp.course_id = c.id AND lp.user_id = ? AND lp.status = 'completed') as completed_lessons
     FROM courses c
     LEFT JOIN employee_enrolments ee ON ee.course_id = c.id AND ee.user_id = ?
     WHERE c.is_published = 1 AND c.is_archived = 0
     ORDER BY c.level_number ASC`,
    [user.userId, user.userId]
  );

  const activities = dbAll<{
    course_id: string | null;
    slug: string;
    title: string;
    activity_type: string;
  }>(`SELECT course_id, slug, title, activity_type FROM activities`);

  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner show={banner.show} title={banner.title} message={banner.message} />

        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              STRUCTURED PROGRESSION ROADMAP
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
              Your 9-Level EPS Learning Journey
            </h1>
            <p className="text-xs text-[#AAB6C6] mt-1 max-w-2xl">
              Follow the progression map from Level 01 EPS Foundation through Level 09 Final
              Certification. Administrators can customize module order and department paths at any time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusPill variant="cyan">
              <Layers className="h-3 w-3" /> {user.assignedPathTitle || "Common Foundation"}
            </StatusPill>
          </div>
        </div>

        {/* Vertical Mission Path */}
        <div className="relative space-y-4">
          <div className="hidden md:block absolute left-7 top-6 bottom-6 w-0.5 bg-gradient-to-b from-[#41D9FF] via-[#246BFD]/50 to-white/10" />

          {courses.map((course) => {
            const status = course.status || (course.level_number === 1 ? "unlocked" : "locked");
            const isLocked = status === "locked";
            const isCompleted = status === "completed";
            const pct = isCompleted ? 100 : (course.progress_percent ?? 0);
            const courseActivities = activities.filter((a) => a.course_id === course.id);

            return (
              <div
                key={course.id}
                className="relative md:pl-16"
              >
                {/* Node Indicator */}
                <div
                  className={`hidden md:flex absolute left-3 top-6 h-9 w-9 items-center justify-center rounded-full border-2 font-mono text-xs font-bold z-10 ${
                    isCompleted
                      ? "border-[#25C481] bg-[#0B1220] text-[#25C481]"
                      : isLocked
                        ? "border-white/15 bg-[#0B111C] text-[#AAB6C6]"
                        : "border-[#41D9FF] bg-[#246BFD] text-white shadow-[0_0_18px_rgba(65,217,255,0.45)]"
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : isLocked ? (
                    <Lock className="h-4 w-4" />
                  ) : (
                    String(course.level_number).padStart(2, "0")
                  )}
                </div>

                <div
                  className={`panel-surface rounded-2xl p-5 sm:p-6 transition-all ${
                    isLocked
                      ? "opacity-75 border-white/[0.06]"
                      : isCompleted
                        ? "border-[#25C481]/35"
                        : "border-[#246BFD]/45"
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="space-y-2 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#41D9FF]">
                          LEVEL {String(course.level_number).padStart(2, "0")}
                        </span>
                        <span className="text-[#AAB6C6]/40">•</span>
                        <span className="text-xs text-[#AAB6C6]">{course.category}</span>
                        <span className="font-mono text-[10px] text-[#AAB6C6]">v{course.version}.0</span>
                        <GovernanceBadge status={course.approval_status} />
                      </div>
                      <h2 className="font-display text-lg sm:text-xl font-bold text-[#F5F7FA]">
                        {course.title}
                      </h2>
                      <p className="text-xs text-[#AAB6C6] leading-relaxed">
                        {course.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-[#AAB6C6]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-[#41D9FF]" />
                          ~{course.estimated_minutes} min
                        </span>
                        <span>
                          Lessons:{" "}
                          <strong className="text-[#F5F7FA]">
                            {course.completed_lessons}/{course.lesson_count}
                          </strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#25C481]" />
                          Pass: {course.passing_score}%
                        </span>
                      </div>

                      {courseActivities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-2">
                          {courseActivities.slice(0, 4).map((a) => (
                            <span
                              key={a.slug}
                              className="rounded-md border border-white/10 bg-[#0B1220] px-2 py-0.5 text-[10px] text-[#AAB6C6]"
                            >
                              {a.title}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-between gap-3 shrink-0 min-w-[180px]">
                      <div className="w-full lg:text-right">
                        <div className="flex items-center justify-between lg:justify-end gap-2 text-xs font-mono">
                          <span className="text-[#AAB6C6]">Progress</span>
                          <span className={isCompleted ? "text-[#25C481]" : "text-[#41D9FF]"}>
                            {pct}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isCompleted ? "bg-[#25C481]" : "bg-[#246BFD]"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      {isLocked ? (
                        <div className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-2.5 text-xs font-medium text-[#AAB6C6]">
                          <Lock className="h-3.5 w-3.5" />
                          Complete Level {String(course.level_number - 1).padStart(2, "0")} First
                        </div>
                      ) : (
                        <Link
                          href={`/courses/${course.slug}`}
                          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors ${
                            isCompleted
                              ? "border border-[#25C481]/40 bg-[#25C481]/15 text-[#25C481] hover:bg-[#25C481]/25"
                              : "bg-[#246BFD] text-white hover:bg-[#1C5CE5]"
                          }`}
                        >
                          <PlayCircle className="h-4 w-4" />
                          {isCompleted ? "Review Level" : "Open Level"}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
