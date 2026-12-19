"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Timer,
  Sparkles,
  Crosshair,
  AlertTriangle,
} from "lucide-react";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

export interface ActivityRecord {
  id: string;
  slug: string;
  title: string;
  instructions: string;
  activity_type: string;
  config: Record<string, unknown>;
  passing_score: number;
  time_limit_seconds: number | null;
  xp_reward: number;
}

interface SubmitFeedback {
  passed: boolean;
  passingScore: number;
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  xpAwarded: number;
  unlockedBadges?: string[];
  details: Array<{ label: string; correct: boolean; explanation?: string }>;
}

export function ActivityEngine({ activity }: { activity: ActivityRecord }) {
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<SubmitFeedback | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);

  useEffect(() => {
    setStartedAt(Date.now());
  }, [activity.id]);

  async function submitResponse(payload: unknown) {
    setSubmitting(true);
    const dur = startedAt ? Math.round((Date.now() - startedAt) / 1000) : 0;
    const res = await fetch(`/api/activities/${activity.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ response: payload, durationSeconds: dur }),
    });
    const data = await res.json();
    if (res.ok) setResult(data);
    setSubmitting(false);
  }

  function resetAll() {
    setResult(null);
    setStartedAt(Date.now());
  }

  return (
    <div className="space-y-5">
      {typeof activity.config.disclaimer === "string" && (
        <div className="rounded-xl border border-[#FFB547]/30 bg-[#FFB547]/[0.07] px-4 py-3 text-xs text-[#FFB547] flex items-start gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{activity.config.disclaimer}</span>
        </div>
      )}

      {!result ? (
        <div className="panel-surface rounded-2xl p-6">
          {activity.activity_type === "drag_drop" && (
            <DragDropActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "matching" && (
            <MatchingActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "process_sequence" && (
            <SequenceActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "find_difference" && (
            <FindDifferenceActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "memory" && (
            <MemoryActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "image_id" && (
            <ImageIdActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "hotspots" && (
            <HotspotsActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "branching_scenario" && (
            <BranchingScenarioActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
          {activity.activity_type === "timed_challenge" && (
            <TimedChallengeActivity
              config={activity.config}
              timeLimit={activity.time_limit_seconds || 45}
              onSubmit={submitResponse}
              submitting={submitting}
            />
          )}
          {activity.activity_type === "knowledge_recall" && (
            <KnowledgeRecallActivity config={activity.config} onSubmit={submitResponse} submitting={submitting} />
          )}
        </div>
      ) : (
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
                  {result.passed ? "Activity Passed!" : "Keep Practicing — Try Again"}
                </h3>
                <p className="text-xs text-[#AAB6C6]">
                  Score: <strong className="text-[#41D9FF]">{result.scorePercent}%</strong> (
                  {result.correctCount}/{result.totalCount}) • Passing Threshold:{" "}
                  {result.passingScore}%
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
                onClick={resetAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#101827] px-4 py-2 text-xs font-semibold text-[#F5F7FA] hover:border-[#41D9FF]/50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retry Activity
              </button>
            </div>
          </div>

          {result.unlockedBadges && result.unlockedBadges.length > 0 && (
            <div className="rounded-xl border border-[#41D9FF]/35 bg-[#41D9FF]/10 p-3.5 text-xs text-[#41D9FF]">
              Badge Unlocked: <strong>{result.unlockedBadges.join(", ")}</strong>
            </div>
          )}

          <div className="space-y-2">
            {result.details.map((d, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5 flex items-start gap-2.5 text-xs"
              >
                {d.correct ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#25C481] mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-[#FF5D68] mt-0.5" />
                )}
                <div>
                  <p className="font-medium text-[#F5F7FA]">{d.label}</p>
                  {d.explanation && (
                    <p className="text-[#AAB6C6] mt-0.5 leading-relaxed">{d.explanation}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* A. DRAG & DROP (Supports HTML5 Drag + Accessible Click-to-Assign) */
function DragDropActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const items = (config.items as Array<{ id: string; label: string }>) || [];
  const targets =
    (config.targets as Array<{ id: string; prompt: string; assetKey?: string }>) || [];
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [placements, setPlacements] = useState<Record<string, string>>({});

  function assign(targetId: string, itemId: string) {
    setPlacements((prev) => ({ ...prev, [targetId]: itemId }));
    setSelectedItem(null);
  }

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs text-[#AAB6C6] mb-3">
          Drag a label onto a slot below, OR click a label and then click its matching slot:
        </p>
        <div className="flex flex-wrap gap-2">
          {items.map((it) => {
            const used = Object.values(placements).includes(it.id);
            const active = selectedItem === it.id;
            return (
              <button
                key={it.id}
                type="button"
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", it.id)}
                onClick={() => setSelectedItem(active ? null : it.id)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all cursor-grab ${
                  active
                    ? "border-[#41D9FF] bg-[#246BFD] text-white"
                    : used
                      ? "border-[#25C481]/35 bg-[#25C481]/10 text-[#25C481]"
                      : "border-white/15 bg-[#0B1220] text-[#F5F7FA] hover:border-[#41D9FF]/50"
                }`}
              >
                {it.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        {targets.map((t) => {
          const placedId = placements[t.id];
          const placedLabel = items.find((i) => i.id === placedId)?.label;
          return (
            <div
              key={t.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain");
                if (id) assign(t.id, id);
              }}
              onClick={() => {
                if (selectedItem) assign(t.id, selectedItem);
              }}
              className={`rounded-xl border-2 border-dashed p-4 space-y-3 transition-colors cursor-pointer ${
                placedLabel
                  ? "border-[#41D9FF]/60 bg-[#141F30]"
                  : "border-white/15 bg-[#0B1220] hover:border-[#41D9FF]/45"
              }`}
            >
              {t.assetKey && <EpsVisualCard assetKey={t.assetKey} showCaption={false} />}
              <p className="text-xs text-[#AAB6C6]">{t.prompt}</p>
              <div className="rounded-lg bg-[#070B12] border border-white/10 px-3 py-2 text-xs font-mono">
                {placedLabel ? (
                  <span className="text-[#41D9FF] font-semibold">{placedLabel}</span>
                ) : (
                  <span className="text-[#AAB6C6]/50">Drop or click to assign label...</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        disabled={submitting || Object.keys(placements).length < targets.length}
        onClick={() => onSubmit({ placements })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Verifying..." : "Submit Drag & Drop Answers"}
      </button>
    </div>
  );
}

/* B. MATCHING PUZZLE */
function MatchingActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const pairs =
    (config.pairs as Array<{ id: string; term: string; definition: string }>) || [];
  const [shuffledDefs, setShuffledDefs] = useState(pairs);
  const [selectedTerm, setSelectedTerm] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});

  useEffect(() => {
    setShuffledDefs([...pairs].reverse());
  }, [pairs]);

  return (
    <div className="space-y-5">
      <p className="text-xs text-[#AAB6C6]">
        Click a term on the left, then click its corresponding definition on the right to link them.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="space-y-2.5">
          {pairs.map((p) => {
            const active = selectedTerm === p.id;
            const paired = Boolean(matches[p.id]);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedTerm(p.id)}
                className={`w-full text-left rounded-xl border p-3.5 text-xs font-semibold transition-all ${
                  active
                    ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                    : paired
                      ? "border-[#25C481]/45 bg-[#25C481]/10 text-[#25C481]"
                      : "border-white/10 bg-[#0B1220] text-[#F5F7FA] hover:border-[#41D9FF]/40"
                }`}
              >
                {p.term}
                {paired && (
                  <span className="block font-normal text-[11px] text-[#AAB6C6] mt-1">
                    Linked ✓
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {shuffledDefs.map((d) => {
            const linkedTo = Object.entries(matches).find(([, val]) => val === d.id)?.[0];
            const linkedTerm = pairs.find((p) => p.id === linkedTo)?.term;
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  if (!selectedTerm) return;
                  setMatches((prev) => ({ ...prev, [selectedTerm]: d.id }));
                  setSelectedTerm(null);
                }}
                className={`w-full text-left rounded-xl border p-3.5 text-xs transition-all ${
                  linkedTo
                    ? "border-[#41D9FF]/45 bg-[#141F30] text-[#F5F7FA]"
                    : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:border-[#41D9FF]/45"
                }`}
              >
                {d.definition}
                {linkedTerm && (
                  <span className="mt-1.5 inline-block rounded bg-[#246BFD]/20 px-2 py-0.5 font-mono text-[10px] text-[#41D9FF]">
                    Matched: {linkedTerm}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        disabled={submitting || Object.keys(matches).length < pairs.length}
        onClick={() => onSubmit({ matches })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Checking Pairs..." : "Verify Matched Pairs"}
      </button>
    </div>
  );
}

/* C. PROCESS SEQUENCE */
function SequenceActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const rawSteps =
    (config.steps as Array<{ id: string; order: number; title: string; detail?: string }>) || [];
  const [items, setItems] = useState(rawSteps);

  useEffect(() => {
    // Deterministic shuffled initial display
    setItems([...rawSteps].sort((a, b) => a.title.localeCompare(b.title)));
  }, [rawSteps]);

  function move(idx: number, dir: -1 | 1) {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= items.length) return;
    const copy = [...items];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setItems(copy);
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#AAB6C6]">
        Use the up/down arrows to arrange the stages into the logical educational sequence from 1 to{" "}
        {items.length}:
      </p>
      <div className="space-y-2.5">
        {items.map((st, idx) => (
          <div
            key={st.id}
            className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1220] p-3.5"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#246BFD]/20 font-mono text-xs font-bold text-[#41D9FF]">
                {idx + 1}
              </span>
              <div>
                <p className="text-xs font-semibold text-[#F5F7FA]">{st.title}</p>
                {st.detail && <p className="text-[11px] text-[#AAB6C6]">{st.detail}</p>}
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => move(idx, -1)}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-[#F5F7FA] hover:border-[#41D9FF] disabled:opacity-30"
                aria-label="Move up"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === items.length - 1}
                onClick={() => move(idx, 1)}
                className="rounded-lg border border-white/10 bg-[#141F30] p-1.5 text-[#F5F7FA] hover:border-[#41D9FF] disabled:opacity-30"
                aria-label="Move down"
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
        onClick={() => onSubmit({ order: items.map((i) => i.id) })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
      >
        {submitting ? "Verifying Sequence..." : "Submit Process Sequence"}
      </button>
    </div>
  );
}

/* D. FIND THE DIFFERENCE (Supports Visual SVG & Interactive Density Sheet Review) */
function FindDifferenceActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const diffs =
    (config.differences as Array<{
      id: string;
      x: number;
      y: number;
      radius: number;
      label: string;
      explanation: string;
    }>) || [];
  const tableRows =
    (config.tableRows as Array<{
      rowId: string;
      kind: "header" | "row";
      col1: string;
      col2: string;
      col3: string;
      col4: string;
      flagRowId?: string;
      flagCol3Id?: string;
      flagCol4Id?: string;
    }>) || [];
  const isTableMode = config.mode === "table_review" && tableRows.length > 0;
  const [foundIds, setFoundIds] = useState<string[]>([]);

  function toggleSpot(id: string) {
    setFoundIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  if (isTableMode) {
    const headerRow = tableRows.find((r) => r.kind === "header");
    const dataRows = tableRows.filter((r) => r.kind === "row");
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#AAB6C6]">
            Click all {diffs.length} flagged headers or anomaly rows on this simulated grade sheet
            requiring QC verification or correction:
          </span>
          <span className="font-mono text-[#41D9FF]">
            Flagged: {foundIds.length}/{diffs.length}
          </span>
        </div>

        <div className="rounded-xl border border-[#41D9FF]/30 bg-[#070B12] overflow-hidden">
          <div className="border-b border-white/10 bg-[#101827] px-4 py-2.5 font-mono text-[11px] text-[#FFB547]">
            {typeof config.tableTitle === "string"
              ? config.tableTitle
              : "[ILLUSTRATIVE EDUCATIONAL ACTIVITY] Simulated Density Reference Sheet"}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              {headerRow && (
                <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[11px] text-[#AAB6C6]">
                  <tr>
                    <th className="px-4 py-3">{headerRow.col1}</th>
                    <th className="px-4 py-3">{headerRow.col2}</th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => headerRow.flagCol3Id && toggleSpot(headerRow.flagCol3Id)}
                        className={`rounded-lg border px-2.5 py-1 text-left transition-colors ${
                          headerRow.flagCol3Id && foundIds.includes(headerRow.flagCol3Id)
                            ? "border-[#25C481] bg-[#25C481]/15 text-[#25C481]"
                            : "border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFB547] hover:border-[#41D9FF]"
                        }`}
                      >
                        {headerRow.col3}
                      </button>
                    </th>
                    <th className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => headerRow.flagCol4Id && toggleSpot(headerRow.flagCol4Id)}
                        className={`rounded-lg border px-2.5 py-1 text-left transition-colors ${
                          headerRow.flagCol4Id && foundIds.includes(headerRow.flagCol4Id)
                            ? "border-[#25C481] bg-[#25C481]/15 text-[#25C481]"
                            : "border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFB547] hover:border-[#41D9FF]"
                        }`}
                      >
                        {headerRow.col4}
                      </button>
                    </th>
                  </tr>
                </thead>
              )}
              <tbody className="divide-y divide-white/[0.06]">
                {dataRows.map((row) => {
                  const found = Boolean(row.flagRowId && foundIds.includes(row.flagRowId));
                  return (
                    <tr
                      key={row.rowId}
                      onClick={() => row.flagRowId && toggleSpot(row.flagRowId)}
                      className={`transition-colors ${
                        row.flagRowId ? "cursor-pointer hover:bg-[#141F30]" : ""
                      } ${
                        found
                          ? "bg-[#25C481]/12 text-[#25C481]"
                          : "text-[#F5F7FA]"
                      }`}
                    >
                      <td className="px-4 py-2.5 font-mono font-semibold">{row.col1}</td>
                      <td className="px-4 py-2.5 font-mono text-[#AAB6C6]">{row.col2}</td>
                      <td className="px-4 py-2.5 font-mono">{row.col3}</td>
                      <td className="px-4 py-2.5 font-mono">
                        {row.col4}
                        {found && (
                          <span className="ml-2 rounded bg-[#25C481]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#25C481]">
                            FLAGGED ✓
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {foundIds.length > 0 && (
          <div className="grid sm:grid-cols-2 gap-2">
            {diffs
              .filter((d) => foundIds.includes(d.id))
              .map((d) => (
                <div
                  key={d.id}
                  className="rounded-lg border border-[#25C481]/30 bg-[#25C481]/10 p-2.5 text-xs"
                >
                  <p className="font-semibold text-[#25C481]">{d.label}</p>
                  <p className="text-[#AAB6C6] text-[11px] mt-0.5">{d.explanation}</p>
                </div>
              ))}
          </div>
        )}

        <button
          type="button"
          disabled={submitting || foundIds.length === 0}
          onClick={() => onSubmit({ foundIds })}
          className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
        >
          {submitting ? "Submitting Review..." : "Submit Sheet Verification"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#AAB6C6]">
          Inspect the Reference Sample (left) and click all {diffs.length} visual anomalies on the
          Inspection Sample (right).
        </span>
        <span className="font-mono text-[#41D9FF]">
          Spotted: {foundIds.length}/{diffs.length}
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Reference Clean Sample */}
        <div className="rounded-xl border border-[#25C481]/30 bg-[#070B12] p-3">
          <p className="font-mono text-[10px] text-[#25C481] mb-2">REFERENCE SAMPLE (CLEAN)</p>
          <svg viewBox="0 0 100 100" className="w-full aspect-[4/3] rounded-lg bg-[#0D1626]">
            <rect x="12" y="14" width="76" height="72" rx="4" fill="#DCE3EE" stroke="#8998B0" strokeWidth="1.5" />
            {[22, 34, 46, 58, 70, 78].map((x) =>
              [24, 38, 52, 66, 76].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="4.8" fill="#E9EEF5" stroke="#B6C2D4" strokeWidth="0.6" />
              ))
            )}
          </svg>
        </div>

        {/* Inspection Sample with Interactive Anomaly Hotspots */}
        <div className="rounded-xl border border-[#41D9FF]/35 bg-[#070B12] p-3">
          <p className="font-mono text-[10px] text-[#41D9FF] mb-2">
            INSPECTION SAMPLE (CLICK DIFFERENCES)
          </p>
          <svg viewBox="0 0 100 100" className="w-full aspect-[4/3] rounded-lg bg-[#0D1626]">
            <rect x="12" y="14" width="76" height="72" rx="4" fill="#DCE3EE" stroke="#8998B0" strokeWidth="1.5" />
            {[22, 34, 46, 58, 70, 78].map((x) =>
              [24, 38, 52, 66, 76].map((y) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="4.8" fill="#E9EEF5" stroke="#B6C2D4" strokeWidth="0.6" />
              ))
            )}
            {/* Visual anomaly cues */}
            <circle cx="26" cy="28" r="4.5" fill="#101827" opacity="0.7" />
            <ellipse cx="72" cy="34" rx="6" ry="3" fill="#8C9BB2" />
            <circle cx="44" cy="68" r="2.2" fill="#2A3441" />
            <polygon points="88,86 76,86 88,72" fill="#0D1626" />

            {diffs.map((d) => {
              const found = foundIds.includes(d.id);
              return (
                <g key={d.id} onClick={() => toggleSpot(d.id)} className="cursor-pointer">
                  <circle
                    cx={d.x}
                    cy={d.y}
                    r={d.radius}
                    fill={found ? "rgba(37,196,129,0.22)" : "transparent"}
                    stroke={found ? "#25C481" : "transparent"}
                    strokeWidth="1.8"
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {foundIds.length > 0 && (
        <div className="grid sm:grid-cols-2 gap-2">
          {diffs
            .filter((d) => foundIds.includes(d.id))
            .map((d) => (
              <div key={d.id} className="rounded-lg border border-[#25C481]/30 bg-[#25C481]/10 p-2.5 text-xs">
                <p className="font-semibold text-[#25C481]">{d.label}</p>
                <p className="text-[#AAB6C6] text-[11px]">{d.explanation}</p>
              </div>
            ))}
        </div>
      )}

      <button
        type="button"
        disabled={submitting || foundIds.length === 0}
        onClick={() => onSubmit({ foundIds })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Submitting Inspection..." : "Submit Visual Inspection"}
      </button>
    </div>
  );
}

/* E. MEMORY GAME */
function MemoryActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const pairs = (config.pairs as Array<{ id: string; frontA: string; frontB: string }>) || [];
  const [cards, setCards] = useState<Array<{ uid: string; pairId: string; text: string }>>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    const deck = pairs.flatMap((p) => [
      { uid: `${p.id}_a`, pairId: p.id, text: p.frontA },
      { uid: `${p.id}_b`, pairId: p.id, text: p.frontB },
    ]);
    // Deterministic interleaved order
    deck.sort((a, b) => a.text.localeCompare(b.text));
    setCards(deck);
  }, [pairs]);

  function clickCard(uid: string) {
    const card = cards.find((c) => c.uid === uid);
    if (!card || matchedIds.includes(card.pairId) || flipped.includes(uid) || flipped.length === 2) {
      return;
    }
    const next = [...flipped, uid];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [c1, c2] = next.map((id) => cards.find((c) => c.uid === id)!);
      if (c1.pairId === c2.pairId) {
        setMatchedIds((prev) => [...prev, c1.pairId]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 850);
      }
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs font-mono">
        <span className="text-[#41D9FF]">
          Matched: {matchedIds.length}/{pairs.length}
        </span>
        <span className="text-[#AAB6C6]">Moves: {moves}</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {cards.map((c) => {
          const isOpen = flipped.includes(c.uid) || matchedIds.includes(c.pairId);
          const isMatched = matchedIds.includes(c.pairId);
          return (
            <button
              key={c.uid}
              type="button"
              onClick={() => clickCard(c.uid)}
              className={`h-24 rounded-xl border p-3 text-xs font-semibold transition-all ${
                isMatched
                  ? "border-[#25C481] bg-[#25C481]/15 text-[#25C481]"
                  : isOpen
                    ? "border-[#41D9FF] bg-[#1A2940] text-[#F5F7FA]"
                    : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:border-[#41D9FF]/45"
              }`}
            >
              {isOpen ? c.text : "EPACK CELL"}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={submitting || matchedIds.length === 0}
        onClick={() => onSubmit({ matchedIds, moves })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Submitting..." : "Complete Memory Challenge"}
      </button>
    </div>
  );
}

/* F. IMAGE IDENTIFICATION */
function ImageIdActivity({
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
      question: string;
      options: string[];
    }>) || [];
  const [answers, setAnswers] = useState<Record<string, number>>({});

  return (
    <div className="space-y-6">
      {rounds.map((r, idx) => (
        <div
          key={r.id}
          className="grid md:grid-cols-12 gap-4 items-center rounded-xl border border-white/10 bg-[#0B1220] p-4"
        >
          <div className="md:col-span-5">
            <EpsVisualCard assetKey={r.assetKey} showCaption={false} />
          </div>
          <div className="md:col-span-7 space-y-3">
            <p className="font-mono text-[10px] text-[#41D9FF]">IMAGE {idx + 1}</p>
            <p className="text-sm font-semibold text-[#F5F7FA]">{r.question}</p>
            <div className="space-y-2">
              {r.options.map((opt, oi) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [r.id]: oi }))}
                  className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                    answers[r.id] === oi
                      ? "border-[#41D9FF] bg-[#246BFD]/25 text-white"
                      : "border-white/10 bg-[#141F30] text-[#AAB6C6] hover:text-white"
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
        disabled={submitting || Object.keys(answers).length < rounds.length}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Checking..." : "Submit Identifications"}
      </button>
    </div>
  );
}

/* G. INTERACTIVE HOTSPOTS */
function HotspotsActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const assetKey = (config.assetKey as string) || "factory_floor";
  const hotspots =
    (config.hotspots as Array<{ id: string; x: number; y: number; title: string; body: string }>) ||
    [];
  const [activeId, setActiveId] = useState<string>(hotspots[0]?.id || "");
  const [inspectedIds, setInspectedIds] = useState<string[]>(hotspots[0] ? [hotspots[0].id] : []);

  const current = hotspots.find((h) => h.id === activeId) || hotspots[0];

  function inspect(id: string) {
    setActiveId(id);
    setInspectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs">
        <span className="text-[#AAB6C6]">Click every numbered beacon to reveal its explanation.</span>
        <span className="font-mono text-[#41D9FF]">
          Inspected: {inspectedIds.length}/{hotspots.length}
        </span>
      </div>

      <div className="relative rounded-xl border border-white/10 overflow-hidden bg-[#070B12]">
        <EpsVisualCard assetKey={assetKey} showCaption={false} className="border-0 rounded-none" />
        {hotspots.map((h, idx) => {
          const seen = inspectedIds.includes(h.id);
          const active = activeId === h.id;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => inspect(h.id)}
              style={{ left: `${h.x}%`, top: `${h.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full font-mono text-xs font-bold border-2 transition-transform hover:scale-110 ${
                active
                  ? "border-white bg-[#41D9FF] text-[#070B12] shadow-[0_0_20px_#41D9FF]"
                  : seen
                    ? "border-[#25C481] bg-[#0B1220] text-[#25C481]"
                    : "border-[#41D9FF] bg-[#246BFD] text-white"
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {current && (
        <div className="rounded-xl border border-[#41D9FF]/35 bg-[#0B1220] p-4 flex items-start gap-3">
          <Crosshair className="h-4 w-4 text-[#41D9FF] mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-[#F5F7FA]">{current.title}</p>
            <p className="text-xs text-[#AAB6C6] mt-1 leading-relaxed">{current.body}</p>
          </div>
        </div>
      )}

      <button
        type="button"
        disabled={submitting || inspectedIds.length < hotspots.length}
        onClick={() => onSubmit({ inspectedIds })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-40"
      >
        {submitting ? "Completing..." : "Complete Hotspot Exploration"}
      </button>
    </div>
  );
}

/* H. BRANCHING SCENARIOS */
function BranchingScenarioActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const nodes =
    (config.nodes as Array<{
      id: string;
      situation: string;
      choices: Array<{
        id: string;
        label: string;
        nextNodeId: string | null;
        isOptimal: boolean;
        feedback: string;
      }>;
    }>) || [];
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [lastFeedback, setLastFeedback] = useState<{ optimal: boolean; text: string } | null>(null);

  const node = nodes[currentIdx];
  if (!node) return null;

  const pickedId = selections[node.id];

  function choose(choice: (typeof node.choices)[number]) {
    setSelections((prev) => ({ ...prev, [node.id]: choice.id }));
    setLastFeedback({ optimal: choice.isOptimal, text: choice.feedback });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between text-xs font-mono text-[#41D9FF]">
        <span>
          SCENARIO STEP {currentIdx + 1} OF {nodes.length}
        </span>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#0B1220] p-5 text-sm text-[#F5F7FA] leading-relaxed">
        {node.situation}
      </div>

      <div className="space-y-2.5">
        {node.choices.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => choose(c)}
            className={`w-full text-left rounded-xl border p-4 text-xs transition-colors ${
              pickedId === c.id
                ? "border-[#41D9FF] bg-[#246BFD]/20 text-white"
                : "border-white/10 bg-[#141F30] text-[#AAB6C6] hover:text-white"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {lastFeedback && (
        <div
          className={`rounded-xl border p-4 text-xs ${
            lastFeedback.optimal
              ? "border-[#25C481]/40 bg-[#25C481]/10 text-[#25C481]"
              : "border-[#FFB547]/40 bg-[#FFB547]/10 text-[#FFB547]"
          }`}
        >
          {lastFeedback.text}
        </div>
      )}

      {pickedId && (
        <div className="flex justify-end">
          {currentIdx < nodes.length - 1 ? (
            <button
              type="button"
              onClick={() => {
                setCurrentIdx((i) => i + 1);
                setLastFeedback(null);
              }}
              className="rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white"
            >
              Continue Scenario
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => onSubmit({ selections })}
              className="rounded-xl bg-[#25C481] px-6 py-2.5 text-xs font-bold text-[#070B12]"
            >
              {submitting ? "Recording..." : "Complete Branching Scenario"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* I. TIMED CHALLENGE */
function TimedChallengeActivity({
  config,
  timeLimit,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  timeLimit: number;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const questions =
    (config.questions as Array<{ id: string; prompt: string; options: string[] }>) || [];
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(timeLimit);
  const [answers, setAnswers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!started || secondsLeft <= 0) return;
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(t);
          onSubmit({ answers });
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [started, secondsLeft, answers, onSubmit]);

  if (!started) {
    return (
      <div className="text-center py-8 space-y-4">
        <Timer className="h-10 w-10 text-[#41D9FF] mx-auto" />
        <h3 className="font-display text-lg font-bold text-[#F5F7FA]">
          Ready for the {timeLimit}-Second Sprint?
        </h3>
        <p className="text-xs text-[#AAB6C6] max-w-md mx-auto">
          Answer {questions.length} rapid EPS reinforcement questions before time expires.
        </p>
        <button
          type="button"
          onClick={() => setStarted(true)}
          className="rounded-xl bg-[#246BFD] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1C5CE5]"
        >
          Start Timed Challenge
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-xl border border-[#41D9FF]/30 bg-[#0B1220] px-4 py-2.5">
        <span className="text-xs text-[#AAB6C6]">
          Answered: {Object.keys(answers).length}/{questions.length}
        </span>
        <span
          className={`font-mono text-sm font-bold flex items-center gap-1.5 ${
            secondsLeft <= 10 ? "text-[#FF5D68]" : "text-[#41D9FF]"
          }`}
        >
          <Timer className="h-4 w-4" /> {secondsLeft}s
        </span>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="rounded-xl border border-white/10 bg-[#0B1220] p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#F5F7FA]">
              {idx + 1}. {q.prompt}
            </p>
            <div className="grid sm:grid-cols-3 gap-2">
              {q.options.map((opt, oi) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oi }))}
                  className={`rounded-lg border px-3 py-2 text-xs text-left ${
                    answers[q.id] === oi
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
      </div>

      <button
        type="button"
        disabled={submitting}
        onClick={() => onSubmit({ answers })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white"
      >
        Submit Sprint Answers
      </button>
    </div>
  );
}

/* J. KNOWLEDGE RECALL (Spaced Repetition) */
function KnowledgeRecallActivity({
  config,
  onSubmit,
  submitting,
}: {
  config: Record<string, unknown>;
  onSubmit: (p: unknown) => void;
  submitting: boolean;
}) {
  const cards =
    (config.cards as Array<{ id: string; lessonRef: string; prompt: string; answer: string }>) ||
    [];
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [ratings, setRatings] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <p className="text-xs text-[#AAB6C6]">
        Spaced Repetition: Think through each question from earlier lessons, flip to verify, and
        rate your confidence.
      </p>
      {cards.map((c) => (
        <div key={c.id} className="rounded-xl border border-white/10 bg-[#0B1220] p-4 space-y-3">
          <span className="font-mono text-[10px] text-[#41D9FF]">{c.lessonRef}</span>
          <p className="text-sm font-semibold text-[#F5F7FA]">{c.prompt}</p>
          {!revealed[c.id] ? (
            <button
              type="button"
              onClick={() => setRevealed((prev) => ({ ...prev, [c.id]: true }))}
              className="rounded-lg border border-[#41D9FF]/40 bg-[#141F30] px-3.5 py-2 text-xs font-medium text-[#41D9FF]"
            >
              Reveal Verified Answer
            </button>
          ) : (
            <div className="space-y-3">
              <div className="rounded-lg border border-[#25C481]/30 bg-[#25C481]/10 p-3 text-xs text-[#F5F7FA]">
                {c.answer}
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "confident", label: "Recalled Confidently" },
                  { id: "reviewed", label: "Partially Recalled — Reviewed" },
                  { id: "revisit", label: "Need to Revisit Lesson" },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setRatings((prev) => ({ ...prev, [c.id]: opt.id }))}
                    className={`rounded-lg border px-3 py-1.5 text-[11px] font-medium ${
                      ratings[c.id] === opt.id
                        ? "border-[#41D9FF] bg-[#246BFD] text-white"
                        : "border-white/10 bg-[#141F30] text-[#AAB6C6]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ))}

      <button
        type="button"
        disabled={submitting || Object.keys(ratings).length < cards.length}
        onClick={() => onSubmit({ ratings })}
        className="rounded-xl bg-[#246BFD] px-6 py-2.5 text-xs font-semibold text-white disabled:opacity-40"
      >
        {submitting ? "Saving Recall..." : "Complete Spaced Recall"}
      </button>
    </div>
  );
}
