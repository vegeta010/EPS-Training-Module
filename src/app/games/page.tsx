import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Gamepad2, CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, StatusPill } from "@/components/ui/Primitives";

export default async function GamesArcadePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const games = dbAll<{
    id: string;
    slug: string;
    title: string;
    instructions: string;
    activity_type: string;
    passing_score: number;
    xp_reward: number;
    best_score: number | null;
    passed_any: number;
  }>(
    `SELECT a.id, a.slug, a.title, a.instructions, a.activity_type, a.passing_score, a.xp_reward,
            (SELECT MAX(score_percent) FROM activity_attempts aa WHERE aa.activity_id = a.id AND aa.user_id = ?) as best_score,
            (SELECT COUNT(*) FROM activity_attempts aa WHERE aa.activity_id = a.id AND aa.user_id = ? AND aa.passed = 1) as passed_any
     FROM activities a
     WHERE a.activity_type LIKE 'game_%'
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
            ORIGINAL EPACK EPS LEARNING GAMES (8 MISSIONS)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Puzzle & Industrial Mission Arcade
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Master EPS materials, polymer concepts, factory equipment, defect detection, production
            sequencing, safety readiness, and real-world applications through interactive missions.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {games.map((g, idx) => (
            <Link
              key={g.id}
              href={`/games/${g.slug}`}
              className="panel-surface-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <StatusPill variant="info">MISSION 0{idx + 1}</StatusPill>
                  {g.passed_any > 0 ? (
                    <StatusPill variant="success">
                      <CheckCircle2 className="h-3 w-3" /> Cleared ({g.best_score}%)
                    </StatusPill>
                  ) : (
                    <Gamepad2 className="h-4 w-4 text-[#41D9FF]" />
                  )}
                </div>
                <h2 className="font-display text-lg font-bold text-[#F5F7FA]">{g.title}</h2>
                <p className="text-xs text-[#AAB6C6] leading-relaxed">{g.instructions}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/[0.07] text-xs font-mono">
                <span className="inline-flex items-center gap-1.5 text-[#41D9FF]">
                  <ShieldCheck className="h-3.5 w-3.5" /> +{g.xp_reward} XP • Pass {g.passing_score}%
                </span>
                <span className="inline-flex items-center gap-1 text-[#F5F7FA]">
                  Play Mission <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </AuthenticatedShell>
  );
}
