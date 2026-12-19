import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import "@/lib/db/seed";
import { dbGet, dbRun, newId, nowIso, safeJsonParse } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { awardXp, unlockBadge } from "@/lib/gamification";

export const runtime = "nodejs";

const submitSchema = z.object({
  response: z.unknown(),
  durationSeconds: z.number().int().min(0).max(7200).default(0),
});

interface GradeResult {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  details: Array<{ label: string; correct: boolean; explanation?: string }>;
}

function gradeActivityServerSide(
  activityType: string,
  config: Record<string, unknown>,
  response: unknown
): GradeResult {
  const r = (response && typeof response === "object" ? response : {}) as Record<string, unknown>;

  switch (activityType) {
    case "drag_drop": {
      const targets = (config.targets as Array<{ id: string; prompt: string; correctItemId: string }>) || [];
      const placements = (r.placements as Record<string, string>) || {};
      let correct = 0;
      const details = targets.map((t) => {
        const ok = placements[t.id] === t.correctItemId;
        if (ok) correct++;
        return { label: t.prompt, correct: ok };
      });
      return {
        scorePercent: targets.length ? Math.round((correct / targets.length) * 100) : 100,
        correctCount: correct,
        totalCount: targets.length,
        details,
      };
    }

    case "matching": {
      const pairs = (config.pairs as Array<{ id: string; term: string; definition: string }>) || [];
      const matches = (r.matches as Record<string, string>) || {};
      let correct = 0;
      const details = pairs.map((p) => {
        const ok = matches[p.id] === p.id;
        if (ok) correct++;
        return { label: p.term, correct: ok, explanation: p.definition };
      });
      return {
        scorePercent: pairs.length ? Math.round((correct / pairs.length) * 100) : 100,
        correctCount: correct,
        totalCount: pairs.length,
        details,
      };
    }

    case "process_sequence":
    case "game_sequence": {
      const steps =
        (config.steps as Array<{ id: string; order: number; title?: string; label?: string }>) ||
        (config.stages as Array<{ id: string; order: number; title?: string; label?: string }>) ||
        [];
      const sortedExpected = [...steps].sort((a, b) => a.order - b.order);
      const submittedOrder = Array.isArray(r.order) ? (r.order as string[]) : [];
      let correct = 0;
      const details = sortedExpected.map((st, idx) => {
        const ok = submittedOrder[idx] === st.id;
        if (ok) correct++;
        return { label: `Step ${idx + 1}: ${st.title || st.label || st.id}`, correct: ok };
      });
      return {
        scorePercent: sortedExpected.length ? Math.round((correct / sortedExpected.length) * 100) : 100,
        correctCount: correct,
        totalCount: sortedExpected.length,
        details,
      };
    }

    case "find_difference": {
      const diffs = (config.differences as Array<{ id: string; label: string; explanation: string }>) || [];
      const foundIds = new Set(Array.isArray(r.foundIds) ? (r.foundIds as string[]) : []);
      let correct = 0;
      const details = diffs.map((d) => {
        const ok = foundIds.has(d.id);
        if (ok) correct++;
        return { label: d.label, correct: ok, explanation: d.explanation };
      });
      return {
        scorePercent: diffs.length ? Math.round((correct / diffs.length) * 100) : 100,
        correctCount: correct,
        totalCount: diffs.length,
        details,
      };
    }

    case "memory": {
      const pairs = (config.pairs as Array<{ id: string; frontA: string; frontB: string }>) || [];
      const matchedIds = new Set(Array.isArray(r.matchedIds) ? (r.matchedIds as string[]) : []);
      let correct = 0;
      const details = pairs.map((p) => {
        const ok = matchedIds.has(p.id);
        if (ok) correct++;
        return { label: `${p.frontA} ↔ ${p.frontB}`, correct: ok };
      });
      return {
        scorePercent: pairs.length ? Math.round((correct / pairs.length) * 100) : 100,
        correctCount: correct,
        totalCount: pairs.length,
        details,
      };
    }

    case "image_id":
    case "game_bead_id": {
      const rounds = (config.rounds as Array<{ id: string; question?: string; clue?: string; correctIndex: number; explanation?: string }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = rounds.map((rd, i) => {
        const ok = answers[rd.id] === rd.correctIndex;
        if (ok) correct++;
        return {
          label: `Round ${i + 1}: ${rd.question || rd.clue || rd.id}`,
          correct: ok,
          explanation: rd.explanation,
        };
      });
      return {
        scorePercent: rounds.length ? Math.round((correct / rounds.length) * 100) : 100,
        correctCount: correct,
        totalCount: rounds.length,
        details,
      };
    }

    case "hotspots": {
      const hotspots = (config.hotspots as Array<{ id: string; title: string }>) || [];
      const inspected = new Set(Array.isArray(r.inspectedIds) ? (r.inspectedIds as string[]) : []);
      let correct = 0;
      const details = hotspots.map((h) => {
        const ok = inspected.has(h.id);
        if (ok) correct++;
        return { label: h.title, correct: ok };
      });
      return {
        scorePercent: hotspots.length ? Math.round((correct / hotspots.length) * 100) : 100,
        correctCount: correct,
        totalCount: hotspots.length,
        details,
      };
    }

    case "branching_scenario": {
      const nodes =
        (config.nodes as Array<{
          id: string;
          situation: string;
          choices: Array<{ id: string; scoreDelta: number; isOptimal: boolean; feedback: string }>;
        }>) || [];
      const selections = (r.selections as Record<string, string>) || {};
      let earned = 0;
      let maxPossible = 0;
      const details: GradeResult["details"] = [];
      for (const n of nodes) {
        const best = Math.max(...n.choices.map((c) => c.scoreDelta), 0);
        maxPossible += best;
        const picked = n.choices.find((c) => c.id === selections[n.id]);
        if (picked) {
          earned += picked.scoreDelta;
          details.push({
            label: n.situation.slice(0, 65) + "...",
            correct: picked.isOptimal,
            explanation: picked.feedback,
          });
        } else {
          details.push({ label: n.situation.slice(0, 65) + "...", correct: false });
        }
      }
      return {
        scorePercent: maxPossible > 0 ? Math.round((earned / maxPossible) * 100) : 100,
        correctCount: details.filter((d) => d.correct).length,
        totalCount: nodes.length,
        details,
      };
    }

    case "timed_challenge": {
      const questions = (config.questions as Array<{ id: string; prompt: string; correctIndex: number }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = questions.map((q) => {
        const ok = answers[q.id] === q.correctIndex;
        if (ok) correct++;
        return { label: q.prompt, correct: ok };
      });
      return {
        scorePercent: questions.length ? Math.round((correct / questions.length) * 100) : 100,
        correctCount: correct,
        totalCount: questions.length,
        details,
      };
    }

    case "knowledge_recall": {
      const cards = (config.cards as Array<{ id: string; prompt: string }>) || [];
      const ratings = (r.ratings as Record<string, string>) || {};
      let pts = 0;
      const details = cards.map((c) => {
        const rate = ratings[c.id];
        const ok = rate === "confident" || rate === "reviewed";
        if (rate === "confident") pts += 1;
        else if (rate === "reviewed") pts += 0.75;
        return { label: c.prompt, correct: ok };
      });
      return {
        scorePercent: cards.length ? Math.round((pts / cards.length) * 100) : 100,
        correctCount: details.filter((d) => d.correct).length,
        totalCount: cards.length,
        details,
      };
    }

    case "game_polymer": {
      const slots = (config.slots as Array<{ id: string; label: string; expectedToken: string }>) || [];
      const filled = (r.slots as Record<string, string>) || {};
      let correct = 0;
      const details = slots.map((s) => {
        const ok = filled[s.id] === s.expectedToken;
        if (ok) correct++;
        return { label: s.label, correct: ok };
      });
      return {
        scorePercent: slots.length ? Math.round((correct / slots.length) * 100) : 100,
        correctCount: correct,
        totalCount: slots.length,
        details,
      };
    }

    case "game_factory": {
      const stations = (config.stations as Array<{ id: string; name: string; correctIndex: number }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = stations.map((s) => {
        const ok = answers[s.id] === s.correctIndex;
        if (ok) correct++;
        return { label: s.name, correct: ok };
      });
      return {
        scorePercent: stations.length ? Math.round((correct / stations.length) * 100) : 100,
        correctCount: correct,
        totalCount: stations.length,
        details,
      };
    }

    case "game_defect": {
      const cases = (config.cases as Array<{ id: string; title: string; correctIndex: number; explanation: string }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = cases.map((c) => {
        const ok = answers[c.id] === c.correctIndex;
        if (ok) correct++;
        return { label: c.title, correct: ok, explanation: c.explanation };
      });
      return {
        scorePercent: cases.length ? Math.round((correct / cases.length) * 100) : 100,
        correctCount: correct,
        totalCount: cases.length,
        details,
      };
    }

    case "game_safety": {
      const scenarios = (config.scenarios as Array<{ id: string; hazard: string; correctIndex: number; explanation: string }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = scenarios.map((sc) => {
        const ok = answers[sc.id] === sc.correctIndex;
        if (ok) correct++;
        return { label: sc.hazard, correct: ok, explanation: sc.explanation };
      });
      return {
        scorePercent: scenarios.length ? Math.round((correct / scenarios.length) * 100) : 100,
        correctCount: correct,
        totalCount: scenarios.length,
        details,
      };
    }

    case "game_applications": {
      const items = (config.items as Array<{ id: string; product: string; benefit: string }>) || [];
      const matches = (r.matches as Record<string, string>) || {};
      let correct = 0;
      const details = items.map((it) => {
        const ok = matches[it.id] === it.id;
        if (ok) correct++;
        return { label: it.product, correct: ok, explanation: it.benefit };
      });
      return {
        scorePercent: items.length ? Math.round((correct / items.length) * 100) : 100,
        correctCount: correct,
        totalCount: items.length,
        details,
      };
    }

    case "game_final_mission": {
      const stages = (config.stages as Array<{ id: string; sector: string; correctIndex: number; explanation: string }>) || [];
      const answers = (r.answers as Record<string, number>) || {};
      let correct = 0;
      const details = stages.map((st) => {
        const ok = answers[st.id] === st.correctIndex;
        if (ok) correct++;
        return { label: st.sector, correct: ok, explanation: st.explanation };
      });
      return {
        scorePercent: stages.length ? Math.round((correct / stages.length) * 100) : 100,
        correctCount: correct,
        totalCount: stages.length,
        details,
      };
    }

    default:
      return { scorePercent: 100, correctCount: 1, totalCount: 1, details: [] };
  }
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid activity submission payload." }, { status: 400 });
  }

  const activity = dbGet<{
    id: string;
    slug: string;
    title: string;
    activity_type: string;
    config_json: string;
    passing_score: number;
    xp_reward: number;
  }>(`SELECT * FROM activities WHERE id = ? OR slug = ?`, [id, id]);

  if (!activity) {
    return NextResponse.json({ error: "Activity not found." }, { status: 404 });
  }

  const config = safeJsonParse<Record<string, unknown>>(activity.config_json, {});
  const grade = gradeActivityServerSide(activity.activity_type, config, parsed.data.response);
  const passed = grade.scorePercent >= (activity.passing_score || 70);

  let xpAwarded = 0;
  let totalXp: number | undefined;
  const unlockedBadges: string[] = [];

  if (passed) {
    const xp = awardXp({
      userId: auth.user.userId,
      amount: activity.xp_reward || 60,
      sourceType: activity.activity_type.startsWith("game_") ? "game" : "activity",
      sourceId: activity.id,
      description: `Completed ${activity.title}`,
      idempotencyKey: `activity_pass:${auth.user.userId}:${activity.id}`,
    });
    xpAwarded = xp.amount;
    totalXp = xp.totalXp;

    // Trigger domain badges server-side
    const badgeMap: Record<string, string> = {
      game_bead_id: "material_master",
      game_polymer: "material_master",
      process_sequence: "process_navigator",
      game_sequence: "process_navigator",
      game_factory: "process_navigator",
      find_difference: "quality_detective",
      game_defect: "quality_detective",
      game_safety: "safety_champion",
      branching_scenario: "safety_champion",
    };
    const bCode = badgeMap[activity.activity_type];
    if (bCode) {
      const bRes = unlockBadge(auth.user.userId, bCode);
      if (bRes.unlocked && bRes.badgeName) unlockedBadges.push(bRes.badgeName);
    }
  }

  const attemptId = newId("aatt");
  dbRun(
    `INSERT INTO activity_attempts (id, user_id, activity_id, score_percent, passed, response_json, feedback_json, duration_seconds, xp_awarded, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      attemptId,
      auth.user.userId,
      activity.id,
      grade.scorePercent,
      passed ? 1 : 0,
      JSON.stringify(parsed.data.response ?? {}),
      JSON.stringify(grade.details),
      parsed.data.durationSeconds,
      xpAwarded,
      nowIso(),
    ]
  );

  return NextResponse.json({
    ok: true,
    attemptId,
    passed,
    passingScore: activity.passing_score,
    scorePercent: grade.scorePercent,
    correctCount: grade.correctCount,
    totalCount: grade.totalCount,
    details: grade.details,
    xpAwarded,
    totalXp,
    unlockedBadges,
  });
}
