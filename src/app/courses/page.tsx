import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Clock, Lock, CheckCircle2, ArrowRight } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, GovernanceBadge, StatusPill } from "@/components/ui/Primitives";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

export default async function CoursesPage() {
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
    estimated_minutes: number;
    version: number;
    thumbnail_key: string;
    approval_status: string;
    status: string | null;
    progress_percent: number | null;
  }>(
    `SELECT c.id, c.slug, c.title, c.subtitle, c.description, c.level_number, c.category,
            c.estimated_minutes, c.version, c.thumbnail_key, c.approval_status,
            ee.status, ee.progress_percent
     FROM courses c
     LEFT JOIN employee_enrolments ee ON ee.course_id = c.id AND ee.user_id = ?
     WHERE c.is_published = 1 AND c.is_archived = 0
     ORDER BY c.level_number ASC`,
    [user.userId]
  );

  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner show={banner.show} title={banner.title} message={banner.message} />

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            COURSE CATALOG
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            EPACK EPS Academy Courses
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Browse all structured curriculum modules. Level 01 (Introduction to EPS) is fully playable with demo videos, activities, games, and certification.
          </p>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {courses.map((c) => {
            const status = c.status || (c.level_number === 1 ? "unlocked" : "locked");
            const locked = status === "locked";
            const done = status === "completed";

            return (
              <div
                key={c.id}
                className="panel-surface rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <EpsVisualCard assetKey={c.thumbnail_key} showCaption={false} className="rounded-none border-0 border-b border-white/10" />
                  <div className="p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#41D9FF]">
                        LEVEL {String(c.level_number).padStart(2, "0")} • v{c.version}.0
                      </span>
                      <GovernanceBadge status={c.approval_status} />
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                      {c.title}
                    </h2>
                    <p className="text-xs text-[#AAB6C6] line-clamp-3 leading-relaxed">
                      {c.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-[#AAB6C6]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#41D9FF]" /> {c.estimated_minutes} min
                    </span>
                    {done ? (
                      <StatusPill variant="success">
                        <CheckCircle2 className="h-3 w-3" /> Completed
                      </StatusPill>
                    ) : locked ? (
                      <StatusPill variant="muted">
                        <Lock className="h-3 w-3" /> Locked
                      </StatusPill>
                    ) : (
                      <StatusPill variant="info">{c.progress_percent ?? 0}% Done</StatusPill>
                    )}
                  </div>

                  <Link
                    href={`/courses/${c.slug}`}
                    className={`inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                      locked
                        ? "border border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:text-white"
                        : "bg-[#246BFD] text-white hover:bg-[#1C5CE5]"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    {locked ? "Preview Syllabus" : "Open Course Overview"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
