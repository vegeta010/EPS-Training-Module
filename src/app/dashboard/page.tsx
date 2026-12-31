import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  PlayCircle,
  Lock,
  CheckCircle2,
  ArrowRight,
  Award,
  Flame,
  Zap,
  BadgeCheck,
  Bell,
  Gamepad2,
  Factory,
  ClipboardCheck,
  Film,
} from "lucide-react";
import { getCurrentUser, getLearnerRank } from "@/lib/auth/session";
import { dbAll, dbGet } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { formatDisplayDate } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, ProgressRing, StatusPill } from "@/components/ui/Primitives";
import { DailyChallengeWidget } from "@/components/dashboard/DailyChallengeWidget";

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const courses = dbAll<{
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    level_number: number;
    estimated_minutes: number;
    status: string | null;
    progress_percent: number | null;
  }>(
    `SELECT c.id, c.slug, c.title, c.subtitle, c.level_number, c.estimated_minutes,
            ee.status, ee.progress_percent
     FROM courses c
     LEFT JOIN employee_enrolments ee ON ee.course_id = c.id AND ee.user_id = ?
     WHERE c.is_published = 1 AND c.is_archived = 0
     ORDER BY c.level_number ASC`,
    [user.userId]
  );

  const completedModules = courses.filter((c) => c.status === "completed").length;
  const remainingModules = Math.max(0, courses.length - completedModules);
  const overallPercent =
    courses.length > 0
      ? Math.round(
          courses.reduce((acc, c) => acc + (c.progress_percent ?? 0), 0) /
            courses.length
        )
      : 0;

  // Next unfinished lesson inside an unlocked/in-progress course
  const nextLesson = dbGet<{
    id: string;
    title: string;
    summary: string;
    course_title: string;
    course_slug: string;
    level_number: number;
    estimated_minutes: number;
    watched_percent: number | null;
  }>(
    `SELECT l.id, l.title, l.summary, c.title as course_title, c.slug as course_slug,
            c.level_number, l.estimated_minutes, vp.watched_percent
     FROM lessons l
     JOIN courses c ON c.id = l.course_id
     JOIN employee_enrolments ee ON ee.course_id = c.id AND ee.user_id = ?
     LEFT JOIN lesson_progress lp ON lp.lesson_id = l.id AND lp.user_id = ?
     LEFT JOIN videos v ON v.lesson_id = l.id
     LEFT JOIN video_progress vp ON vp.video_id = v.id AND vp.user_id = ?
     WHERE ee.status IN ('unlocked','in_progress')
       AND (lp.status IS NULL OR lp.status != 'completed')
     ORDER BY c.level_number ASC, l.sequence_order ASC
     LIMIT 1`,
    [user.userId, user.userId, user.userId]
  );

  const earnedBadges = dbAll<{
    id: string;
    name: string;
    description: string;
    earned_at: string;
  }>(
    `SELECT b.id, b.name, b.description, eb.earned_at
     FROM employee_badges eb
     JOIN badges b ON b.id = eb.badge_id
     WHERE eb.user_id = ?
     ORDER BY eb.earned_at DESC
     LIMIT 4`,
    [user.userId]
  );

  const certCount =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM certificates WHERE user_id = ? AND status = 'active'`,
      [user.userId]
    )?.cnt ?? 0;

  const notifications = dbAll<{
    id: string;
    type: string;
    title: string;
    message: string;
    action_url: string | null;
    is_read: number;
  }>(
    `SELECT id, type, title, message, action_url, is_read
     FROM notifications
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 4`,
    [user.userId]
  );

  const today = new Date().toISOString().slice(0, 10);
  const dailyDone = Boolean(
    dbGet<{ id: string }>(
      `SELECT id FROM xp_transactions WHERE idempotency_key = ?`,
      [`daily_challenge:${user.userId}:${today}`]
    )
  );

  const rank = getLearnerRank(user.totalXp, certCount > 0);
  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner show={banner.show} title={banner.title} message={banner.message} />

        {/* A. Welcome Section & B. Learning Progress Telemetry */}
        <section className="panel-surface rounded-2xl p-6 sm:p-7 relative overflow-hidden">
          <div
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-15 blur-3xl"
            style={{ background: "radial-gradient(circle, #246BFD, transparent 70%)" }}
          />
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusPill variant="cyan">{rank.title}</StatusPill>
                <span className="font-mono text-xs text-[#AAB6C6]">
                  {user.employeeCode} • {user.departmentName}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA]">
                Welcome back, {user.fullName}.
              </h1>
              <p className="text-xs sm:text-sm text-[#AAB6C6] max-w-2xl">
                Assigned Path:{" "}
                <span className="text-[#F5F7FA] font-medium">
                  {user.assignedPathTitle || "Common Onboarding & EPS Foundation"}
                </span>
                {user.trainingDeadline && (
                  <>
                    {" "}• Target Deadline:{" "}
                    <span className="font-mono text-[#FFB547]">
                      {formatDisplayDate(user.trainingDeadline)}
                    </span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-5">
              <ProgressRing percent={overallPercent} size={92} stroke={8} label="Complete" />
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2.5">
                  <p className="text-[10px] text-[#AAB6C6]">Completed / Left</p>
                  <p className="font-mono text-sm font-bold text-[#F5F7FA] mt-0.5">
                    {completedModules} / {remainingModules}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2.5">
                  <p className="text-[10px] text-[#AAB6C6]">Current Level</p>
                  <p className="font-mono text-sm font-bold text-[#41D9FF] mt-0.5">
                    LVL {String(user.currentLevelNumber).padStart(2, "0")}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2.5">
                  <p className="text-[10px] text-[#AAB6C6] flex items-center gap-1">
                    <Zap className="h-3 w-3 text-[#41D9FF]" /> Total XP
                  </p>
                  <p className="font-mono text-sm font-bold text-[#F5F7FA] mt-0.5">
                    {user.totalXp.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2.5">
                  <p className="text-[10px] text-[#AAB6C6] flex items-center gap-1">
                    <Flame className="h-3 w-3 text-[#FFB547]" /> Streak / Certs
                  </p>
                  <p className="font-mono text-sm font-bold text-[#F5F7FA] mt-0.5">
                    {user.currentStreak}d • {certCount}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* C. Continue Learning Hero + Quick Launchers */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 panel-surface rounded-2xl p-6 flex flex-col justify-between gap-5 border-[#246BFD]/35">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#41D9FF]">
                  CONTINUE LEARNING
                </span>
                {nextLesson && (
                  <StatusPill variant="info">
                    LEVEL {String(nextLesson.level_number).padStart(2, "0")} •{" "}
                    {nextLesson.estimated_minutes} min
                  </StatusPill>
                )}
              </div>
              {nextLesson ? (
                <>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#F5F7FA]">
                    {nextLesson.title}
                  </h2>
                  <p className="text-xs text-[#AAB6C6] leading-relaxed">
                    {nextLesson.summary}
                  </p>
                </>
              ) : (
                <>
                  <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
                    Ready for Level 01 Final Assessment!
                  </h2>
                  <p className="text-xs text-[#AAB6C6]">
                    You have completed your active demo lessons. Take the final assessment to unlock
                    Level 02 and generate your sample certificate.
                  </p>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.07]">
              <div className="text-xs text-[#AAB6C6]">
                {nextLesson ? (
                  <>
                    Course: <span className="text-[#F5F7FA]">{nextLesson.course_title}</span>
                    {typeof nextLesson.watched_percent === "number" && (
                      <span className="ml-2 font-mono text-[#41D9FF]">
                        ({nextLesson.watched_percent}% watched)
                      </span>
                    )}
                  </>
                ) : (
                  <span>All active lessons completed</span>
                )}
              </div>
              <Link
                href={
                  nextLesson
                    ? `/lessons/${nextLesson.id}`
                    : "/quizzes/level-01-assessment"
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1C5CE5] shadow-[0_8px_24px_rgba(36,107,253,0.35)]"
              >
                <PlayCircle className="h-4 w-4" />
                Continue Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Quick Interactive Studios */}
          <div className="lg:col-span-4 grid grid-cols-1 gap-3">
            {[
              {
                href: "/videos",
                icon: Film,
                title: "EPACK EPS Video Series",
                sub: "14 Animated Hindi Episodes (EP01–EP14)",
              },
              {
                href: "/simulation",
                icon: Factory,
                title: "3D Material & Factory Lab",
                sub: "Inspect matte EPS beads & plant stations",
              },
              {
                href: "/games",
                icon: Gamepad2,
                title: "8 Custom EPS Games",
                sub: "Bead ID, Polymer Chain, Safety Mission",
              },
              {
                href: "/quizzes/level-01-assessment",
                icon: ClipboardCheck,
                title: "Level 01 Assessment",
                sub: "Pass to unlock Level 02 & Certificate",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.href}
                  href={card.href}
                  className="panel-surface-interactive rounded-xl p-4 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#246BFD]/15 border border-[#41D9FF]/25 text-[#41D9FF]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#F5F7FA]">{card.title}</p>
                      <p className="text-[11px] text-[#AAB6C6]">{card.sub}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-[#AAB6C6]" />
                </Link>
              );
            })}
          </div>
        </section>

        {/* D. Visual 9-Level Learning Journey Map */}
        <section className="panel-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
                EPACK EPS Learning Journey (Levels 01 – 09)
              </h2>
              <p className="text-xs text-[#AAB6C6]">
                Complete each level to unlock subsequent training modules and earn certification.
              </p>
            </div>
            <Link
              href="/journey"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#41D9FF] hover:underline"
            >
              Open Full Interactive Map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {courses.map((c) => {
              const status = c.status || (c.level_number === 1 ? "unlocked" : "locked");
              const isLocked = status === "locked";
              const isDone = status === "completed";
              const pct = c.progress_percent ?? 0;

              return (
                <Link
                  key={c.id}
                  href={isLocked ? "/journey" : `/courses/${c.slug}`}
                  className={`rounded-xl border p-4 transition-all ${
                    isDone
                      ? "border-[#25C481]/40 bg-[#25C481]/[0.06]"
                      : isLocked
                        ? "border-white/[0.06] bg-[#0B111C]/80 opacity-70 hover:opacity-90"
                        : "border-[#246BFD]/45 bg-[#141F30] hover:border-[#41D9FF]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#41D9FF]">
                      LEVEL {String(c.level_number).padStart(2, "0")}
                    </span>
                    {isDone ? (
                      <CheckCircle2 className="h-4 w-4 text-[#25C481]" />
                    ) : isLocked ? (
                      <Lock className="h-4 w-4 text-[#AAB6C6]" />
                    ) : (
                      <StatusPill variant="info">{pct}%</StatusPill>
                    )}
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[#F5F7FA]">{c.title}</h3>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className={`h-full rounded-full ${
                        isDone ? "bg-[#25C481]" : "bg-[#246BFD]"
                      }`}
                      style={{ width: `${isDone ? 100 : pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[#AAB6C6]">
                    {isLocked
                      ? "Locked — Pass previous level to unlock"
                      : isDone
                        ? "Completed • Review anytime"
                        : `Unlocked • ~${c.estimated_minutes} min`}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* E. Achievements, F. Daily Challenge, G. Notifications */}
        <section className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4">
            <DailyChallengeWidget alreadyDone={dailyDone} />
          </div>

          <div className="lg:col-span-4 panel-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
                <Award className="h-4 w-4 text-[#41D9FF]" /> Achievements & Certs
              </h3>
              <Link href="/achievements" className="text-xs text-[#41D9FF] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-2.5">
              {earnedBadges.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3 flex items-center gap-3"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#246BFD]/20 text-[#41D9FF]">
                    <BadgeCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F5F7FA] truncate">{b.name}</p>
                    <p className="text-[11px] text-[#AAB6C6] truncate">{b.description}</p>
                  </div>
                </div>
              ))}
              {earnedBadges.length === 0 && (
                <p className="text-xs text-[#AAB6C6]">
                  Complete your first lesson or game to unlock badges!
                </p>
              )}
            </div>
            <Link
              href="/certificates"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#101827] py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/45"
            >
              Certificates ({certCount} Earned) <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-4 panel-surface rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F5F7FA] flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#41D9FF]" /> Recent Notifications
              </h3>
              <Link href="/notifications" className="text-xs text-[#41D9FF] hover:underline">
                Inbox
              </Link>
            </div>
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <Link
                  key={n.id}
                  href={n.action_url || "/notifications"}
                  className="block rounded-xl border border-white/[0.08] bg-[#0B1220] p-3 hover:border-[#41D9FF]/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#F5F7FA] truncate">{n.title}</p>
                    {!n.is_read && <span className="h-2 w-2 shrink-0 rounded-full bg-[#41D9FF]" />}
                  </div>
                  <p className="mt-1 text-[11px] text-[#AAB6C6] line-clamp-2">{n.message}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </div>
    </AuthenticatedShell>
  );
}
