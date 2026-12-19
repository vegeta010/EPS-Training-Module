import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Trophy, ShieldAlert, Flame } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll, dbGet, safeJsonParse } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { StatusPill } from "@/components/ui/Primitives";

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { tab = "overall" } = await searchParams;

  const setting = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'leaderboard_enabled'`
  );
  const enabled = safeJsonParse<{ enabled?: boolean }>(setting?.value_json, { enabled: true }).enabled !== false;

  if (!enabled) {
    return (
      <AuthenticatedShell>
        <div className="panel-surface rounded-2xl p-10 text-center space-y-3 max-w-xl mx-auto">
          <Trophy className="h-10 w-10 text-[#AAB6C6] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">
            Leaderboards Currently Disabled
          </h1>
          <p className="text-xs text-[#AAB6C6]">
            Your Training Administrator has temporarily disabled academy leaderboards in Settings.
            Continue focusing on your learning levels and assessments!
          </p>
        </div>
      </AuthenticatedShell>
    );
  }

  let rows: Array<{
    user_id: string;
    full_name: string;
    department_name: string;
    current_level_number: number;
    current_streak: number;
    score_xp: number;
    avatar_initials: string;
  }> = [];

  if (tab === "department") {
    rows = dbAll(
      `SELECT e.user_id, e.full_name, d.name as department_name,
              e.current_level_number, e.current_streak, e.total_xp as score_xp, e.avatar_initials
       FROM employees e
       JOIN users u ON u.id = e.user_id
       JOIN departments d ON d.id = e.department_id
       WHERE u.is_active = 1 AND e.department_id = ?
       ORDER BY e.total_xp DESC
       LIMIT 25`,
      [user.departmentId]
    );
  } else if (tab === "monthly") {
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
    rows = dbAll(
      `SELECT e.user_id, e.full_name, d.name as department_name,
              e.current_level_number, e.current_streak,
              COALESCE(SUM(CASE WHEN xt.created_at >= ? THEN xt.amount ELSE 0 END), 0) as score_xp,
              e.avatar_initials
       FROM employees e
       JOIN users u ON u.id = e.user_id
       JOIN departments d ON d.id = e.department_id
       LEFT JOIN xp_transactions xt ON xt.user_id = e.user_id
       WHERE u.is_active = 1
       GROUP BY e.user_id
       ORDER BY score_xp DESC, e.total_xp DESC
       LIMIT 25`,
      [monthStart]
    );
  } else {
    rows = dbAll(
      `SELECT e.user_id, e.full_name, d.name as department_name,
              e.current_level_number, e.current_streak, e.total_xp as score_xp, e.avatar_initials
       FROM employees e
       JOIN users u ON u.id = e.user_id
       JOIN departments d ON d.id = e.department_id
       WHERE u.is_active = 1
       ORDER BY e.total_xp DESC
       LIMIT 25`
    );
  }

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              LEARNING MOMENTUM
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
              EPACK EPS Academy Leaderboard
            </h1>
          </div>

          <div className="inline-flex rounded-xl border border-white/10 bg-[#101827] p-1 text-xs">
            {[
              { id: "overall", label: "Overall" },
              { id: "department", label: `My Dept (${user.departmentName})` },
              { id: "monthly", label: "This Month" },
            ].map((t) => (
              <Link
                key={t.id}
                href={`/leaderboard?tab=${t.id}`}
                className={`rounded-lg px-3.5 py-2 font-medium transition-colors ${
                  tab === t.id
                    ? "bg-[#246BFD] text-white"
                    : "text-[#AAB6C6] hover:text-white"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#141F30]/60 px-4 py-3 text-xs text-[#AAB6C6] flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-[#41D9FF] shrink-0" />
          <span>
            Leaderboard rankings recognize learning consistency and never replace formal competence
            assessments. Private employee records and contact details are never exposed.
          </span>
        </div>

        <div className="panel-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-[#101827] font-mono text-[10px] uppercase tracking-wider text-[#AAB6C6]">
                <tr>
                  <th className="px-5 py-3.5">Rank</th>
                  <th className="px-5 py-3.5">Learner</th>
                  <th className="px-5 py-3.5">Department</th>
                  <th className="px-5 py-3.5">Level</th>
                  <th className="px-5 py-3.5">Streak</th>
                  <th className="px-5 py-3.5 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {rows.map((r, idx) => {
                  const isMe = r.user_id === user.userId;
                  return (
                    <tr
                      key={r.user_id}
                      className={isMe ? "bg-[#246BFD]/15" : "hover:bg-white/[0.02]"}
                    >
                      <td className="px-5 py-3.5 font-mono font-bold text-[#41D9FF]">
                        #{idx + 1}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#101827] border border-white/10 font-mono text-[11px] font-bold text-[#41D9FF]">
                            {r.avatar_initials}
                          </span>
                          <span className="font-semibold text-[#F5F7FA]">
                            {r.full_name} {isMe && <StatusPill variant="cyan">You</StatusPill>}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[#AAB6C6]">{r.department_name}</td>
                      <td className="px-5 py-3.5 font-mono text-[#F5F7FA]">
                        LVL {String(r.current_level_number).padStart(2, "0")}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[#FFB547]">
                        <span className="inline-flex items-center gap-1">
                          <Flame className="h-3.5 w-3.5" /> {r.current_streak}d
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-bold text-[#25C481]">
                        {r.score_xp.toLocaleString()} XP
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AuthenticatedShell>
  );
}
