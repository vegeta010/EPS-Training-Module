"use client";

import React, { useState } from "react";
import { Sparkles, CheckCircle2, XCircle } from "lucide-react";

export function DailyChallengeWidget({ alreadyDone }: { alreadyDone: boolean }) {
  const [selected, setSelected] = useState<number | null>(null);
  const [result, setResult] = useState<{
    correct: boolean;
    xpAwarded: number;
    explanation: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  const options = [
    "Closed polymer cells trap still air, providing lightweight thermal insulation and cushioning.",
    "EPS is filled with liquid coolant inside metal pores.",
    "EPS has high metallic density for electrical wiring.",
    "EPS beads dissolve immediately when exposed to air.",
  ];

  async function submit(idx: number) {
    setSelected(idx);
    setLoading(true);
    const res = await fetch("/api/daily-challenge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedIndex: idx }),
    });
    const data = await res.json();
    setResult(data);
    setLoading(false);
  }

  return (
    <div className="panel-surface rounded-2xl p-5 space-y-3.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#41D9FF]" />
          <h3 className="text-sm font-semibold text-[#F5F7FA]">Daily Challenge</h3>
        </div>
        <span className="rounded-full border border-[#41D9FF]/30 bg-[#41D9FF]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#41D9FF]">
          {alreadyDone || result?.correct ? "COMPLETED" : "+25 XP"}
        </span>
      </div>

      <p className="text-xs text-[#F5F7FA] leading-relaxed">
        Quick Reinforcement: Why is Expanded Polystyrene (EPS) simultaneously ultra-lightweight and
        effective for thermal insulation?
      </p>

      <div className="space-y-2">
        {options.map((opt, idx) => {
          const picked = selected === idx;
          return (
            <button
              key={opt}
              type="button"
              disabled={loading || result?.correct}
              onClick={() => submit(idx)}
              className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs transition-colors ${
                picked && result?.correct
                  ? "border-[#25C481] bg-[#25C481]/15 text-[#F5F7FA]"
                  : picked && result && !result.correct
                    ? "border-[#FF5D68] bg-[#FF5D68]/15 text-[#F5F7FA]"
                    : "border-white/10 bg-[#0B1220] text-[#AAB6C6] hover:border-[#41D9FF]/45 hover:text-[#F5F7FA]"
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>

      {result && (
        <div
          className={`rounded-xl border p-3 text-xs flex items-start gap-2 ${
            result.correct
              ? "border-[#25C481]/35 bg-[#25C481]/10 text-[#25C481]"
              : "border-[#FF5D68]/35 bg-[#FF5D68]/10 text-[#FF5D68]"
          }`}
        >
          {result.correct ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <div>
            <p className="font-semibold">
              {result.correct
                ? result.xpAwarded > 0
                  ? `Correct! +${result.xpAwarded} XP awarded.`
                  : "Correct! (Today's daily XP bonus already claimed.)"
                : "Not quite — review the explanation and try again."}
            </p>
            <p className="text-[#AAB6C6] mt-0.5">{result.explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
