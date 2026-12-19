"use client";

import React, { useState } from "react";
import { AlertTriangle, Info, FileSpreadsheet, ShieldAlert, X } from "lucide-react";

export interface DensityRow {
  grade: string;
  bead_size_mm: string;
  density_3hr_gL: number;
  density_6hr_gL: number;
  flag: string | null;
}

export interface PrimeGradeRow {
  grade: string;
  bead_size_mm: string;
  packing: string;
}

export interface OffshootGradeRow {
  grade: string;
  bead_size_mm: string;
  ratio: string;
  packing: string;
  flag: string | null;
}

export interface Level02VerbatimTablesData {
  source_pdf: string;
  disclaimer: string;
  table_a_density: DensityRow[];
  table_b_prime_grades: PrimeGradeRow[];
  table_c_offshoot_grades: OffshootGradeRow[];
}

export interface TechnicalReviewFlagItem {
  id: string;
  priority: string;
  scope: string;
  title: string;
  finding: string;
  source: string;
  owner: string;
  action: string;
  status: string;
}

function extractFlagCode(flagText: string | null): string | null {
  if (!flagText) return null;
  const m = flagText.match(/TR-\d+/i);
  return m ? m[0].toUpperCase() : null;
}

export function Level02GradeReference({
  tables,
  reviewFlags,
}: {
  tables: Level02VerbatimTablesData;
  reviewFlags: TechnicalReviewFlagItem[];
}) {
  const [view, setView] = useState<"all" | "a" | "b" | "c">("all");
  const [activeFlagId, setActiveFlagId] = useState<string | null>(null);

  const flagById = new Map(reviewFlags.map((f) => [f.id.toUpperCase(), f]));
  const activeFlag = activeFlagId ? flagById.get(activeFlagId) ?? null : null;

  return (
    <section className="panel-surface rounded-2xl border border-[#FFB547]/35 overflow-hidden">
      {/* Header & Mandatory Reference-Only Governance Warning */}
      <div className="border-b border-white/10 bg-[#101827] px-5 py-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#246BFD]/20 border border-[#41D9FF]/35 text-[#41D9FF]">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#41D9FF]">
                LEVEL 02 VERBATIM REFERENCE • SOURCE: {tables.source_pdf}
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#F5F7FA]">
                EPACK Bead Grade &amp; Density Reference (Tables A, B, C)
              </h2>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB547]/45 bg-[#FFB547]/15 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FFB547]">
            <AlertTriangle className="h-3.5 w-3.5" />
            [PENDING EPACK TECHNICAL REVIEW]
          </span>
        </div>

        {/* Mandatory QC Warning */}
        <div className="rounded-xl border border-[#FFB547]/40 bg-[#FFB547]/[0.09] px-4 py-3 text-xs flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-[#FFB547] mt-0.5" />
          <p className="text-[#F5F7FA] leading-relaxed">
            <strong className="text-[#FFB547]">Mandatory Governance Warning:</strong> Reference data
            only — NEVER use as QC pass/fail acceptance limits without approved EPACK QC
            specifications. All values below are preserved verbatim from{" "}
            <span className="font-mono text-[#41D9FF]">{tables.source_pdf}</span>. Click any amber{" "}
            <span className="font-mono text-[#FFB547]">TR-01 / TR-02 / TR-03</span> badge to inspect
            open technical review details.
          </p>
        </div>

        {/* Interactive View Switcher */}
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { id: "all" as const, label: "All Tables (A, B, C)" },
            { id: "a" as const, label: "Table A: Lowest Density (7)" },
            { id: "b" as const, label: "Table B: Prime Grades (5)" },
            { id: "c" as const, label: "Table C: Off-Shoot Blends (5)" },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setView(btn.id)}
              className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                view === btn.id
                  ? "border-[#41D9FF] bg-[#246BFD]/25 text-[#41D9FF]"
                  : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:text-white"
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Technical Review Callout Popover */}
      {activeFlag && (
        <div className="border-b border-[#FFB547]/35 bg-[#FFB547]/[0.1] px-5 py-4 text-xs space-y-2">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#FF5D68]/20 border border-[#FF5D68]/40 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FF5D68]">
                {activeFlag.id} • {activeFlag.priority}
              </span>
              <span className="font-semibold text-[#F5F7FA]">{activeFlag.title}</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveFlagId(null)}
              className="rounded-lg border border-white/15 bg-[#0B1220] p-1 text-[#AAB6C6] hover:text-white"
              aria-label="Close flag details"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-[#F5F7FA] leading-relaxed">{activeFlag.finding}</p>
          <div className="flex flex-wrap gap-4 font-mono text-[11px] text-[#AAB6C6]">
            <span>
              Owner: <strong className="text-[#41D9FF]">{activeFlag.owner}</strong>
            </span>
            <span>
              Source: <strong className="text-[#F5F7FA]">{activeFlag.source}</strong>
            </span>
            <span>
              Status: <strong className="text-[#FFB547]">{activeFlag.status}</strong>
            </span>
          </div>
          <p className="text-[11px] text-[#FFB547]">
            <strong>Required Action:</strong> {activeFlag.action}
          </p>
        </div>
      )}

      <div className="p-5 space-y-6">
        {/* DATA TABLE A — Grade, Bead Size & Lowest Density */}
        {(view === "all" || view === "a") && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#41D9FF]">
                Data Table A — Grade, Bead Size &amp; Lowest Density (Reference Only)
              </h3>
              <span className="text-[11px] text-[#AAB6C6]">
                3-Hr vs 6-Hr Lowest Density (g/L)
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B1220]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-[#101827] font-mono text-[11px] text-[#AAB6C6]">
                  <tr>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-4 py-3">Bead Size (mm)</th>
                    <th className="px-4 py-3 text-center">Lowest Density after 3 Hrs (g/L)</th>
                    <th className="px-4 py-3 text-center">Lowest Density after 6 Hrs (g/L)</th>
                    <th className="px-4 py-3">Technical Review Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {tables.table_a_density.map((row) => {
                    const flagCode = extractFlagCode(row.flag);
                    const flagMeta = flagCode ? flagById.get(flagCode) : undefined;
                    const flagged = Boolean(row.flag);
                    return (
                      <tr
                        key={row.grade}
                        className={
                          flagged
                            ? "bg-[#FFB547]/[0.1] border-l-2 border-l-[#FFB547]"
                            : "hover:bg-white/[0.02]"
                        }
                      >
                        <td
                          className={`px-4 py-2.5 font-mono font-bold ${
                            flagged ? "text-[#FFB547]" : "text-[#F5F7FA]"
                          }`}
                        >
                          {row.grade}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#AAB6C6]">
                          {row.bead_size_mm}
                        </td>
                        <td className="px-4 py-2.5 text-center font-mono text-[#F5F7FA]">
                          {row.density_3hr_gL.toFixed(1)}
                        </td>
                        <td
                          className={`px-4 py-2.5 text-center font-mono ${
                            flagged ? "font-bold text-[#FFB547]" : "text-[#F5F7FA]"
                          }`}
                        >
                          {row.density_6hr_gL.toFixed(1)}
                        </td>
                        <td className="px-4 py-2.5">
                          {flagged ? (
                            <button
                              type="button"
                              title={flagMeta ? `${flagMeta.id}: ${flagMeta.finding}` : row.flag || ""}
                              onClick={() => flagCode && setActiveFlagId(activeFlagId === flagCode ? null : flagCode)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB547]/50 bg-[#FFB547]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB547] hover:bg-[#FFB547]/25"
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>{row.flag}</span>
                              <Info className="h-3 w-3 shrink-0 opacity-80" />
                            </button>
                          ) : (
                            <span className="font-mono text-[11px] text-[#25C481]">
                              Verified in PDF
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
        )}

        {/* DATA TABLE B — Prime Grades */}
        {(view === "all" || view === "b") && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#41D9FF]">
                Data Table B — Prime Grades (221–624)
              </h3>
              <span className="text-[11px] text-[#AAB6C6]">
                Higher grade number = finer bead diameter
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B1220]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-[#101827] font-mono text-[11px] text-[#AAB6C6]">
                  <tr>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-4 py-3">Bead Size (mm)</th>
                    <th className="px-4 py-3">Blend Ratio</th>
                    <th className="px-4 py-3">Packing</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {tables.table_b_prime_grades.map((row) => (
                    <tr key={row.grade} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-mono text-[11px] text-[#41D9FF]">Prime</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-[#F5F7FA]">
                        {row.grade}
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[#F5F7FA]">{row.bead_size_mm}</td>
                      <td className="px-4 py-2.5 text-[#AAB6C6]">Single Prime Cut</td>
                      <td className="px-4 py-2.5 font-mono text-[#AAB6C6]">{row.packing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* DATA TABLE C — Off-Shoot Grades */}
        {(view === "all" || view === "c") && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#41D9FF]">
                Data Table C — Off-Shoot Grades (Blends &amp; Packing)
              </h3>
              <span className="text-[11px] text-[#AAB6C6]">
                Export = 50/50 (850 kg) • Domestic LD = 78/22 (25 kg)
              </span>
            </div>
            <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0B1220]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-[#101827] font-mono text-[11px] text-[#AAB6C6]">
                  <tr>
                    <th className="px-4 py-3">Grade</th>
                    <th className="px-4 py-3">Bead Size (mm)</th>
                    <th className="px-4 py-3">Blend Ratio</th>
                    <th className="px-4 py-3">Packing</th>
                    <th className="px-4 py-3">Technical Review Flag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {tables.table_c_offshoot_grades.map((row) => {
                    const flagCode = extractFlagCode(row.flag);
                    const flagMeta = flagCode ? flagById.get(flagCode) : undefined;
                    const flagged = Boolean(row.flag);
                    return (
                      <tr
                        key={row.grade}
                        className={
                          flagged
                            ? "bg-[#FFB547]/[0.1] border-l-2 border-l-[#FFB547]"
                            : "hover:bg-white/[0.02]"
                        }
                      >
                        <td
                          className={`px-4 py-2.5 font-mono font-bold ${
                            flagged ? "text-[#FFB547]" : "text-[#F5F7FA]"
                          }`}
                        >
                          {row.grade}
                        </td>
                        <td
                          className={`px-4 py-2.5 font-mono ${
                            flagged ? "font-semibold text-[#FFB547]" : "text-[#F5F7FA]"
                          }`}
                        >
                          {row.bead_size_mm}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-[#AAB6C6]">{row.ratio}</td>
                        <td className="px-4 py-2.5 font-mono text-[#AAB6C6]">{row.packing}</td>
                        <td className="px-4 py-2.5">
                          {flagged ? (
                            <button
                              type="button"
                              title={flagMeta ? `${flagMeta.id}: ${flagMeta.finding}` : row.flag || ""}
                              onClick={() => flagCode && setActiveFlagId(activeFlagId === flagCode ? null : flagCode)}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[#FFB547]/50 bg-[#FFB547]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFB547] hover:bg-[#FFB547]/25"
                            >
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              <span>{row.flag}</span>
                              <Info className="h-3 w-3 shrink-0 opacity-80" />
                            </button>
                          ) : (
                            <span className="font-mono text-[11px] text-[#AAB6C6]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
