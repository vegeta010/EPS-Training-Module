"use client";

import React, { useEffect, useState } from "react";
import {
  Gamepad2,
  Play,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  ArrowUp,
  ArrowDown,
  ShieldAlert,
} from "lucide-react";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";
import type { ActivityRecord } from "@/components/activities/ActivityEngine";

interface GameResult {
  passed: boolean;
  passingScore: number;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  xpAwarded: number;
  unlockedBadges?: string[];
  details: Array<{ label: string; correct: boolean; explanation?: string }>;
}

export function EpsGameEngine({ game }: { game: ActivityRecord }) {
  const [phase, setPhase] = useState<"briefing" | "playing" | "results">("briefing");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<GameResult | null>(null);
  const [startedAt, setStartedAt] = useState(0);

  async function submitGame(payload: unknown) {
    setSubmitting(true);
    const dur = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
    const res = await fetch(`/api/activities/${game.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response: payload, durationSeconds: dur }),
    });
    const data = await res.json();
    if (res.ok) {
      setResult(data);
      setPhase("results");
    }
    setSubmitting(false);
  }

  function startGame() {
    setResult(null);
    setStartedAt(Date.now());
    setPhase("playing");
  }

  const disclaimer =
    (game.config.disclaimer as string) || (game.config.scientificDisclaimer as string);

  return (
    <div className="space-y-5">
      {disclaimer && (
        <div className="rounded-xl border border-[#FFB547]/30 bg-[#FFB547]/[0.07] px-4 py-3 text-xs text-[#FFB547] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{disclaimer}</span>
        </div>
      )}

      {/* BRIEFING SCREEN */}
      {phase === "briefing" && (
        <div className="panel-surface rounded-2xl p-8 text-center space-y-5 max-w-2xl mx-auto">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#246BFD]/20 border border-[#41D9FF]/35 text-[#41D9FF]">
            <Gamepad2 className="h-7 w-7" />
          </div>
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-widest text-[#41D9FF]">
              EPACK EPS LEARNING GAME • +{game.xp_reward} XP
            </p>
            <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">{game.title}</h2>
            <p className="text-sm text-[#AAB6C6] leading-relaxed">{game.instructions}</p>
          </div>
          <div className="flex justify-center gap-4 text-xs font-mono text-[#AAB6C6]">
            <span>Pass Score: {game.passing_score}%</span>
            <span>•</span>
            <span>Unlimited Practice Retries</span>
          </div>
          <button
            type="button"
            onClick={startGame}
            className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-7 py-3.5 text-sm font-semibold text-white hover:bg-[#1C5CE5] shadow-[0_10px_28px_rgba(36,107,253,0.4)]"
          >
            <Play className="h-4 w-4 fill-white" /> Start Mission
          </button>
        </div>
      )}

      {/* GAMEPLAY */}
      {phase === "playing" && (
        <div className="panel-surface rounded-2xl p-6">
          {game.activity_type === "game_bead_id" && (
            <BeadIdentifierGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_polymer" && (
            <PolymerChainGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_factory" && (
            <FactoryMissionGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_defect" && (
            <DefectDetectiveGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_sequence" && (
            <ProductionSequenceGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_safety" && (
            <SafetyMissionGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_applications" && (
            <ApplicationMatcherGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
          {game.activity_type === "game_final_mission" && (
            <FinalFactoryMissionGame config={game.config} onSubmit={submitGame} submitting={submitting} />
          )}
        </div>
      )}

      {/* RESULTS SCREEN */}
      {phase === "results" && result && (
        <div className="panel-surface rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              {result.passed ? (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#25C481]/20 text-[#25C481]">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF5D68]/20 text-[#FF5D68]">
                  <XCircle className="h-6 w-6" />
                </div>
              )}
              <div>
                <h3 className="font-display text-xl font-bold text-[#F5F7FA]">
                  {result.passed ? "Mission Accomplished!" : "Mission Incomplete — Retry"}
                </h3>
                <p className="text-xs text-[#AAB6C6]">
                  Score: <strong className="text-[#41D9FF]">{result.scorePercent}%</strong> (
                  {result.correctCount}/{result.totalCount})
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {result.xpAwarded > 0 && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#25C481]/40 bg-[#25C481]/15 px-3 py-1 font-mono text-xs font-bold text-[#25C481]">
                  <Sparkles className="h-3.5 w-3.5" /> +{result.xpAwarded} XP
                </span>
              )}
              <button
                type="button"
                onClick={startGame}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101827] px-4 py-2 text-xs font-semibold text-[#F5F7FA] hover:border-[#41D9FF]/50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Play Again
              </button>
            </div>
          </div>

          {result.unlockedBadges && result.unlockedBadges.length > 0 && (
            <div className="rounded-xl border border-[#41D9FF]/40 bg-[#41D9FF]/10 p-3 text-xs text-[#41D9FF]">
              Badge Earned: <strong>{result.unlockedBadges.join(", ")}</strong>
            </div>
          )}

          <div className="space-y-2">
            {result.details.map((d, i) => (
              <div
                key={i}
                className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 flex items-start gap-2.5 text-xs"
              >
                {d.correct ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25C481] mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-[#FF5D68] mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-[#F5F7FA]">{d.label}</p>
                  {d.explanation && <p className="text-[#AAB6C6] mt-0.5">{d.explanation}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* GAME 1: EPS BEAD IDENTIFIER */
function BeadIdentifierGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const rounds =
    (config.rounds as Array<{
      id: string;
      assetKey: string;
      clue: string;
      options: string[];
    }>) || [];
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const cur = rounds[idx];
  if (!cur) return null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between font-mono text-xs text-[#41D9FF]">
        <span>
          SAMPLE {idx + 1} OF {rounds.length}
        </span>
      </div>
      <div className="grid md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-6">
          <EpsVisualCard assetKey={cur.assetKey} showCaption={false} />
        </div>
        <div className="md:col-span-6 space-y-3">
          <p className="text-xs text-[#AAB6C6]">{cur.clue}</p>
          <p className="text-sm font-semibold text-[#F5F7FA]">Identify this EPS material stage:</p>
          <div className="space-y-2">
            {cur.options.map((opt, oi) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswers((p) => ({ ...p, [cur.id]: oi }))}
                className={`w-full text-left rounded-xl border px-4 py-3 text-xs font-medium ${
                  answers[cur.id] === oi
                    ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                    : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:text-white"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        <button
          type="button"
          disabled={idx === 0}
          onClick={() => setIdx((i) => i - 1)}
          className="rounded-xl border border-white/10 px-4 py-2 text-xs text-[#AAB6C6] disabled:opacity-30"
        >
          Previous
        </button>
        {idx < rounds.length - 1 ? (
          <button
            type="button"
            disabled={answers[cur.id] === undefined}
            onClick={() => setIdx((i) => i + 1)}
            className="rounded-xl bg-[#246BFD] px-5 py-2 text-xs font-semibold text-white disabled:opacity-40"
          >
            Next Sample
          </button>
        ) : (
          <button
            type="button"
            disabled={submitting || Object.keys(answers).length < rounds.length}
            onClick={() => onSubmit({ answers })}
            className="rounded-xl bg-[#25C481] px-6 py-2.5 text-xs font-bold text-[#070B12] disabled:opacity-40"
          >
            Finish & Score Mission
          </button>
        )}
      </div>
    </div>
  );
}

/* GAME 2: BUILD THE POLYMER CHAIN */
function PolymerChainGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const slots = (config.slots as Array<{ id: string; label: string }>) || [];
  const palette = (config.palette as Array<{ id: string; name: string; desc: string }>) || [];
  const [selectedToken, setSelectedToken] = useState<string>(palette[0]?.id || "");
  const [filled, setFilled] = useState<Record<string, string>>({});

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#F5F7FA]">
          1. Select a Conceptual Building Block:
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {palette.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedToken(p.id)}
              className={`rounded-xl border p-3.5 text-left ${
                selectedToken === p.id
                  ? "border-[#41D9FF] bg-[#246BFD]/20"
                  : "border-white/10 bg-[#0B1220]"
              }`}
            >
              <p className="text-xs font-semibold text-[#F5F7FA]">{p.name}</p>
              <p className="text-[11px] text-[#AAB6C6] mt-1">{p.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#F5F7FA]">
          2. Click each Polymer Chain Slot to place your selected block:
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {slots.map((s, idx) => {
            const placed = palette.find((p) => p.id === filled[s.id]);
            return (
              <React.Fragment key={s.id}>
                <button
                  type="button"
                  onClick={() => setFilled((prev) => ({ ...prev, [s.id]: selectedToken }))}
                  className={`min-w-[155px] flex-1 rounded-xl border-2 border-dashed p-3.5 text-left transition-all ${
                    placed
                      ? "border-[#41D9FF] bg-[#141F30]"
                      : "border-white/15 bg-[#0B1220] hover:border-[#41D9FF]/50"
                  }`}
                >
                  <p className="font-mono text-[10px] text-[#41D9FF]">{s.label}</p>
                  <p className="text-xs font-semibold text-[#F5F7FA] mt-1">
                    {placed ? placed.name : "Click to place unit"}
                  </p>
                </button>
                {idx < slots.length - 1 && (
                  <span className="hidden sm:inline font-mono text-[#41D9FF]">—</span>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={submitting || Object.keys(filled).length < slots.length}
        onClick={() => onSubmit({ slots: filled })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
      >
        Verify Polymer Chain
      </button>
    </div>
  );
}

/* GAME 3: FACTORY EXPLORER MISSION */
function FactoryMissionGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const stations =
    (config.stations as Array<{
      id: string;
      name: string;
      assetKey: string;
      purpose: string;
      safety: string;
      checkQuestion: string;
      options: string[];
    }>) || [];
  const [activeId, setActiveId] = useState(stations[0]?.id || "");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const active = stations.find((s) => s.id === activeId) || stations[0];
  if (!active) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {stations.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveId(s.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
              activeId === s.id
                ? "border-[#41D9FF] bg-[#246BFD] text-white"
                : answers[s.id] !== undefined
                  ? "border-[#25C481]/40 bg-[#25C481]/10 text-[#25C481]"
                  : "border-white/10 bg-[#0B1220] text-[#AAB6C6]"
            }`}
          >
            {s.name} {answers[s.id] !== undefined ? "✓" : ""}
          </button>
        ))}
      </div>

      <div className="grid md:grid-cols-12 gap-5">
        <div className="md:col-span-5">
          <EpsVisualCard assetKey={active.assetKey} showCaption={false} />
        </div>
        <div className="md:col-span-7 space-y-3">
          <h3 className="font-display text-lg font-bold text-[#F5F7FA]">{active.name}</h3>
          <p className="text-xs text-[#AAB6C6]">{active.purpose}</p>
          <div className="rounded-lg border border-[#FFB547]/30 bg-[#FFB547]/10 p-2.5 text-xs text-[#FFB547]">
            Safety: {active.safety}
          </div>
          <p className="text-xs font-semibold text-[#F5F7FA] pt-2">{active.checkQuestion}</p>
          <div className="space-y-2">
            {active.options.map((o, oi) => (
              <button
                key={o}
                type="button"
                onClick={() => setAnswers((p) => ({ ...p, [active.id]: oi }))}
                className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs ${
                  answers[active.id] === oi
                    ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                    : "border-white/10 bg-[#0B1220] text-[#AAB6C6]"
                }`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      </div>

      <button
        type="button"
        disabled={submitting || Object.keys(answers).length < stations.length}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#25C481] px-6 py-2.5 text-xs font-bold text-[#070B12] disabled:opacity-40"
      >
        Complete Factory Explorer ({Object.keys(answers).length}/{stations.length})
      </button>
    </div>
  );
}

/* GAME 4: DEFECT DETECTIVE */
function DefectDetectiveGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const cases =
    (config.cases as Array<{
      id: string;
      title: string;
      description: string;
      options: string[];
    }>) || [];
  const [answers, setAnswers] = useState<Record<string, number>>({});

  return (
    <div className="space-y-5">
      {cases.map((c) => (
        <div
          key={c.id}
          className="grid md:grid-cols-12 gap-4 items-center rounded-xl border border-white/10 bg-[#0B1220] p-4"
        >
          <div className="md:col-span-4">
            <EpsVisualCard assetKey="quality_inspection" showCaption={false} />
          </div>
          <div className="md:col-span-8 space-y-2.5">
            <p className="font-mono text-xs text-[#41D9FF]">{c.title}</p>
            <p className="text-xs text-[#F5F7FA]">{c.description}</p>
            <div className="space-y-2 pt-1">
              {c.options.map((opt, oi) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((p) => ({ ...p, [c.id]: oi }))}
                  className={`w-full text-left rounded-lg border px-3.5 py-2 text-xs ${
                    answers[c.id] === oi
                      ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                      : "border-white/10 bg-[#141F30] text-[#AAB6C6]"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>
      ))}
      <button
        type="button"
        disabled={submitting || Object.keys(answers).length < cases.length}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
      >
        Submit Defect Classifications
      </button>
    </div>
  );
}

/* GAME 5: PRODUCTION SEQUENCE CHALLENGE */
function ProductionSequenceGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const stages = (config.stages as Array<{ id: string; order: number; label: string }>) || [];
  const [list, setList] = useState(stages);

  useEffect(() => {
    setList([...stages].sort((a, b) => a.label.localeCompare(b.label)));
  }, [stages]);

  function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    setList(next);
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {list.map((s, i) => (
          <div
            key={s.id}
            className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] p-3.5"
          >
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs font-bold text-[#41D9FF] w-6">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-xs font-semibold text-[#F5F7FA]">{s.label}</span>
            </div>
            <div className="flex gap-1">
              <button
                type="button"
                disabled={i === 0}
                onClick={() => move(i, -1)}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-white disabled:opacity-30"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={i === list.length - 1}
                onClick={() => move(i, 1)}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-white disabled:opacity-30"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        disabled={submitting}
        onClick={() => onSubmit({ order: list.map((x) => x.id) })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white"
      >
        Lock In Production Sequence
      </button>
    </div>
  );
}

/* GAME 6: SAFETY MISSION (UNTIMED) */
function SafetyMissionGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const scenarios =
    (config.scenarios as Array<{ id: string; hazard: string; question: string; options: string[] }>) ||
    [];
  const [answers, setAnswers] = useState<Record<string, number>>({});

  return (
    <div className="space-y-5">
      {scenarios.map((s, idx) => (
        <div key={s.id} className="rounded-xl border border-[#25C481]/25 bg-[#0B1220] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#FFB547]">
            <ShieldAlert className="h-4 w-4" /> Hazard {idx + 1}: {s.hazard}
          </div>
          <p className="text-xs text-[#F5F7FA]">{s.question}</p>
          <div className="space-y-2">
            {s.options.map((opt, oi) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswers((p) => ({ ...p, [s.id]: oi }))}
                className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-xs ${
                  answers[s.id] === oi
                    ? "border-[#25C481] bg-[#25C481]/15 text-white"
                    : "border-white/10 bg-[#141F30] text-[#AAB6C6]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        disabled={submitting || Object.keys(answers).length < scenarios.length}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#25C481] px-6 py-2.5 text-xs font-bold text-[#070B12] disabled:opacity-40"
      >
        Submit Safety Mission
      </button>
    </div>
  );
}

/* GAME 7: EPS APPLICATION MATCHER */
function ApplicationMatcherGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const items = (config.items as Array<{ id: string; product: string; benefit: string }>) || [];
  const [selected, setSelected] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const reversed = [...items].reverse();

  return (
    <div className="space-y-4">
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setSelected(it.id)}
              className={`w-full text-left rounded-xl border p-3.5 text-xs font-semibold ${
                selected === it.id
                  ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                  : matches[it.id]
                    ? "border-[#25C481]/45 bg-[#25C481]/10 text-[#25C481]"
                    : "border-white/10 bg-[#0B1220] text-[#F5F7FA]"
              }`}
            >
              {it.product}
            </button>
          ))}
        </div>
        <div className="space-y-2.5">
          {reversed.map((it) => {
            const linkedProd = items.find((p) => matches[p.id] === it.id)?.product;
            return (
              <button
                key={it.id}
                type="button"
                onClick={() => {
                  if (!selected) return;
                  setMatches((p) => ({ ...p, [selected]: it.id }));
                  setSelected(null);
                }}
                className="w-full text-left rounded-xl border border-white/10 bg-[#0B1220] p-3.5 text-xs text-[#AAB6C6] hover:border-[#41D9FF]/45"
              >
                {it.benefit}
                {linkedProd && (
                  <span className="mt-1 block font-mono text-[10px] text-[#41D9FF]">
                    Matched: {linkedProd}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        disabled={submitting || Object.keys(matches).length < items.length}
        onClick={() => onSubmit({ matches })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
      >
        Verify Application Matches
      </button>
    </div>
  );
}

/* GAME 8: FINAL FACTORY MISSION */
function FinalFactoryMissionGame({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const stages =
    (config.stages as Array<{ id: string; sector: string; prompt: string; options: string[] }>) ||
    [];
  const [answers, setAnswers] = useState<Record<string, number>>({});

  return (
    <div className="space-y-5">
      {stages.map((st) => (
        <div key={st.id} className="rounded-xl border border-white/10 bg-[#0B1220] p-4 space-y-2.5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#41D9FF]">
            {st.sector}
          </p>
          <p className="text-sm font-semibold text-[#F5F7FA]">{st.prompt}</p>
          <div className="space-y-2 pt-1">
            {st.options.map((opt, oi) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAnswers((p) => ({ ...p, [st.id]: oi }))}
                className={`w-full text-left rounded-lg border px-3.5 py-2.5 text-xs ${
                  answers[st.id] === oi
                    ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                    : "border-white/10 bg-[#141F30] text-[#AAB6C6]"
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      <button
        type="button"
        disabled={submitting || Object.keys(answers).length < stages.length}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#25C481] px-6 py-3 text-xs font-bold text-[#070B12] disabled:opacity-40"
      >
        Complete Final Factory Mission
      </button>
    </div>
  );
}
