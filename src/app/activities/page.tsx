import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Puzzle, CheckCircle2, ArrowRight, Timer } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, StatusPill } from "@/components/ui/Primitives";

const TYPE_LABELS: Record<string, string> = {
  drag_drop: "A. Drag & Drop",
  matching: "B. Matching Puzzle",
  process_sequence: "C. Process Sequence",
  find_difference: "D. Find the Difference",
  memory: "E. Memory Game",
  image_id: "F. Image Identification",
  hotspots: "G. Interactive Hotspots",
  branching_scenario: "H. Branching Scenario",
  timed_challenge: "I. Timed Challenge",
  knowledge_recall: "J. Knowledge Recall",
};

export default async function ActivitiesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const activities = dbAll<{
    id: string;
    slug: string;
    title: string;
    instructions: string;
    activity_type: string;
    passing_score: number;
    time_limit_seconds: number | null;
    xp_reward: number;
    best_score: number | null;
    passed_any: number;
  }>(
    `SELECT a.id, a.slug, a.title, a.instructions, a.activity_type, a.passing_score,
            a.time_limit_seconds, a.xp_reward,
            (SELECT MAX(score_percent) FROM activity_attempts aa WHERE aa.activity_id = a.id AND aa.user_id = ?) as best_score,
            (SELECT COUNT(*) FROM activity_attempts aa WHERE aa.activity_id = a.id AND aa.user_id = ? AND aa.passed = 1) as passed_any
     FROM activities a
     WHERE a.activity_type NOT LIKE 'game_%'
     ORDER BY a.id ASC`,
    [user.userId, user.userId]
  );

  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner show={banner.show} title={banner.title} message={banner.message} />

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            REUSABLE ACTIVITY ENGINE (ALL 10 INTERACTIVE FORMATS)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Interactive Learning Activities
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Practice EPS knowledge through drag-and-drop, matching, sequencing, visual spot-the-difference,
            memory cards, interactive hotspots, branching scenarios, timed sprints, and spaced recall.
          </p>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activities.map((a) => (
            <Link
              key={a.id}
              href={`/activities/${a.slug}`}
              className="panel-surface-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <StatusPill variant="cyan">
                    {TYPE_LABELS[a.activity_type] || a.activity_type}
                  </StatusPill>
                  {a.passed_any > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-[#25C481]" />
                  ) : (
                    <Puzzle className="h-4 w-4 text-[#AAB6C6]" />
                  )}
                </div>
                <h2 className="font-display text-base font-bold text-[#F5F7FA]">{a.title}</h2>
                <p className="text-xs text-[#AAB6C6] line-clamp-3 leading-relaxed">
                  {a.instructions}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.07] text-xs font-mono">
                <div className="flex items-center gap-2 text-[#41D9FF]">
                  <span>+{a.xp_reward} XP</span>
                  {a.time_limit_seconds && (
                    <span className="inline-flex items-center gap-1 text-[#FFB547]">
                      <Timer className="h-3 w-3" /> {a.time_limit_seconds}s
                    </span>
                  )}
                </div>
                <span className="inline-flex items-center gap-1 text-[#F5F7FA]">
                  {a.best_score !== null ? `Best ${a.best_score}%` : "Launch"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
