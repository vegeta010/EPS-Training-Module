import React from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbGet, safeJsonParse } from "@/lib/db";
import { sanitizeActivityConfigForClient } from "@/lib/db/activity-configs";
import { getCurriculumBannerState, isCourseDemo } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner } from "@/components/ui/Primitives";
import { EpsGameEngine } from "@/components/games/EpsGameEngine";

export default async function GamePlayPage({
  params,
}: {
  params: Promise<{ gameSlug: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { gameSlug } = await params;

  const row = dbGet<{
    id: string;
    course_id: string | null;
    slug: string;
    title: string;
    instructions: string;
    activity_type: string;
    config_json: string;
    passing_score: number;
    time_limit_seconds: number | null;
    xp_reward: number;
  }>(`SELECT * FROM activities WHERE slug = ? OR id = ?`, [gameSlug, gameSlug]);

  if (!row) notFound();

  const game = {
    ...row,
    config: sanitizeActivityConfigForClient(safeJsonParse<Record<string, unknown>>(row.config_json, {})),
  };

  const isSafety = row.course_id === "crs_lvl_07" || row.activity_type === "game_safety";
  const banner = getCurriculumBannerState();
  const showBanner = row.course_id ? isCourseDemo(row.course_id) : banner.show;

  return (
    <AuthenticatedShell>
      <div className="space-y-5">
        <Link
          href="/games"
          className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C6] hover:text-[#41D9FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to EPS Games Arcade
        </Link>
        <DemoBanner show={showBanner} title={banner.title || "CURRICULUM REVIEW ACTIVE"} compact />
        {isSafety && (
          <div className="rounded-xl border border-[#FF5D68]/40 bg-[#FF5D68]/[0.08] p-4 flex items-start gap-3 text-xs">
            <ShieldAlert className="h-5 w-5 text-[#FF5D68] shrink-0 mt-0.5" />
            <div>
              <p className="font-mono font-bold uppercase tracking-wider text-[#FF5D68]">
                MANDATORY EHS SAFETY DISCLAIMER — AWARENESS ONLY (UNTIMED)
              </p>
              <p className="text-[#F5F7FA] mt-1 leading-relaxed">
                Digital training is awareness-only and never replaces practical site EHS induction,
                LOTO permits, or approved emergency procedures.
              </p>
            </div>
          </div>
        )}
        <EpsGameEngine game={game} />
      </div>
    </AuthenticatedShell>
  );
}
