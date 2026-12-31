import React from "react";
import { redirect } from "next/navigation";
import { Award, Flame, Zap, CheckCircle2, Lock, Sparkles } from "lucide-react";
import { getCurrentUser, getLearnerRank } from "@/lib/auth/session";
import { dbAll, dbGet } from "@/lib/db";
import { formatDisplayDate, formatDisplayDateTime } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { StatusPill } from "@/components/ui/Primitives";

export default async function AchievementsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const badges = dbAll<{
    id: string;
    code: string;
    name: string;
    description: string;
    category: string;
    xp_bonus: number;
    earned_at: string | null;
  }>(
    `SELECT b.id, b.code, b.name, b.description, b.category, b.xp_bonus, eb.earned_at
     FROM badges b
     LEFT JOIN employee_badges eb ON eb.badge_id = b.id AND eb.user_id = ?
     ORDER BY (eb.earned_at IS NULL) ASC, b.created_at ASC`,
    [user.userId]
  );

  const xpHistory = dbAll<{
    id: string;
    amount: number;
    source_type: string;
    description: string;
    created_at: string;
  }>(
    `SELECT id, amount, source_type, description, created_at
     FROM xp_transactions
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT 20`,
    [user.userId]
  );

  const certCount =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM certificates WHERE user_id = ? AND status = 'active'`,
      [user.userId]
    )?.cnt ?? 0;

  const rank = getLearnerRank(user.totalXp, certCount > 0);
  const earnedCount = badges.filter((b) => b.earned_at).length;

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            GAMIFICATION & COMPETENCE MILESTONES
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Employee Achievements & XP Ledger
          </h1>
        </div>

        {/* Rank & Streak Hero */}
        <div className="grid lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 panel-surface rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] text-[#41D9FF]">CURRENT ACADEMY RANK</p>
                <h2 className="font-display text-2xl font-bold text-[#F5F7FA] mt-0.5">
                  {rank.title}
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/12 px-4 py-2 font-mono text-sm font-bold text-[#41D9FF]">
                <Zap className="h-4 w-4" /> {user.totalXp.toLocaleString()} XP
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-mono text-[#AAB6C6]">
                <span>{rank.title}</span>
                <span>
                  {rank.nextTitle
                    ? `${rank.nextXp! - user.totalXp} XP to ${rank.nextTitle}`
                    : "Top Mastery Tier Reached"}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#246BFD] to-[#41D9FF]"
                  style={{ width: `${rank.progressPercent}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-[#AAB6C6]">
              {["Beginner", "Explorer", "Practitioner", "Advanced Learner", "Certified Learner"].map(
                (tier) => (
                  <StatusPill key={tier} variant={rank.title === tier ? "cyan" : "muted"}>
                    {tier}
                  </StatusPill>
                )
              )}
            </div>
          </div>

          <div className="lg:col-span-4 panel-surface rounded-2xl p-6 flex flex-col justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFB547]/15 text-[#FFB547] border border-[#FFB547]/35">
                <Flame className="h-6 w-6" />
              </div>
              <div>
                <p className="text-xs text-[#AAB6C6]">Active Learning Streak</p>
                <p className="font-display text-2xl font-bold text-[#F5F7FA]">
                  {user.currentStreak} Days
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
              <div className="rounded-xl bg-[#0B1220] border border-white/[0.06] p-3">
                <p className="text-[10px] text-[#AAB6C6]">Best Streak</p>
                <p className="text-sm font-bold text-[#F5F7FA] mt-0.5">{user.longestStreak}d</p>
              </div>
              <div className="rounded-xl bg-[#0B1220] border border-white/[0.06] p-3">
                <p className="text-[10px] text-[#AAB6C6]">Badges Earned</p>
                <p className="text-sm font-bold text-[#25C481] mt-0.5">
                  {earnedCount}/{badges.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Badge Showcase */}
        <section className="space-y-4">
          <h2 className="font-display text-lg font-bold text-[#F5F7FA]">
            Academy Badges ({earnedCount} of {badges.length} Unlocked)
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {badges.map((b) => {
              const earned = Boolean(b.earned_at);
              return (
                <div
                  key={b.id}
                  className={`panel-surface rounded-2xl p-5 space-y-3 border ${
                    earned ? "border-[#41D9FF]/40" : "border-white/[0.06] opacity-70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        earned
                          ? "bg-[#246BFD]/25 text-[#41D9FF] border border-[#41D9FF]/35"
                          : "bg-[#0B1220] text-[#AAB6C6]"
                      }`}
                    >
                      {earned ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
                    </div>
                    <span className="font-mono text-[10px] text-[#41D9FF]">+{b.xp_bonus} XP</span>
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#F5F7FA]">{b.name}</h3>
                    <p className="text-xs text-[#AAB6C6] mt-1 leading-relaxed">{b.description}</p>
                  </div>
                  <div className="pt-2 border-t border-white/[0.06] text-[10px] font-mono">
                    {earned ? (
                      <span className="text-[#25C481] inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Earned {formatDisplayDate(b.earned_at)}
                      </span>
                    ) : (
                      <span className="text-[#AAB6C6]">Locked milestone</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Server-Verified XP Transaction Ledger */}
        <section className="panel-surface rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#F5F7FA] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#41D9FF]" /> Server-Verified XP Ledger
            </h2>
            <span className="text-[11px] font-mono text-[#AAB6C6]">
              Idempotent Anti-Farming Protection Active
            </span>
          </div>
          <div className="space-y-2">
            {xpHistory.map((tx) => (
              <div
                key={tx.id}
                className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-[#0B1220] px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-medium text-[#F5F7FA]">{tx.description}</p>
                  <p className="font-mono text-[10px] text-[#AAB6C6] mt-0.5">
                    {tx.source_type.toUpperCase()} • {formatDisplayDateTime(tx.created_at)}
                  </p>
                </div>
                <span className="font-mono font-bold text-[#25C481]">+{tx.amount} XP</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AuthenticatedShell>
  );
}
