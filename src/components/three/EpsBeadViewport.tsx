"use client";

import React, { Component, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Box, Eye, Layers, RotateCcw } from "lucide-react";
import type { BeadStage } from "./EpsBeadCanvas";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

const EpsBeadCanvas = dynamic(() => import("./EpsBeadCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs font-mono text-[#41D9FF]">
      Initializing 3D EPS Material Viewport...
    </div>
  ),
});

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

const STAGE_INFO: Record<
  BeadStage,
  { label: string; title: string; detail: string; assetKey: string }
> = {
  raw: {
    label: "1. Raw Resin Beads",
    title: "Dense Unexpanded Polystyrene Resin",
    detail:
      "Small, compact polymer spheres containing an embedded blowing agent before controlled thermal expansion.",
    assetKey: "raw_material",
  },
  pre_expanded: {
    label: "2. Pre-Expanded Beads",
    title: "Matte Closed-Cell Expanded Beads",
    detail:
      "After controlled expansion, beads become lightweight matte spheres whose volume is largely trapped still air.",
    assetKey: "pre_expanded",
  },
  moulded: {
    label: "3. Moulded EPS Foam",
    title: "Fused Cellular Block / Protective Shape",
    detail:
      "Stabilized beads fuse tightly inside a mould cavity into rigid, shock-absorbing thermal insulation products.",
    assetKey: "moulded_eps",
  },
};

export function EpsBeadViewport() {
  const [stage, setStage] = useState<BeadStage>("pre_expanded");
  const [cutaway, setCutaway] = useState(false);
  const [mode2D, setMode2D] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setMode2D(true);
    }
  }, []);

  const current = STAGE_INFO[stage];

  return (
    <div className="panel-surface rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#101827] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Box className="h-4 w-4 text-[#41D9FF]" />
          <div>
            <h3 className="text-sm font-semibold text-[#F5F7FA]">
              Interactive 3D EPS Material Inspector
            </h3>
            <p className="text-[11px] text-[#AAB6C6]">
              Drag to orbit • Scroll to zoom • Educational material visualization
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCutaway((c) => !c)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
              cutaway
                ? "border-[#41D9FF] bg-[#41D9FF]/15 text-[#41D9FF]"
                : "border-white/10 bg-[#141F30] text-[#AAB6C6] hover:text-white"
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {cutaway ? "Cutaway ON" : "Cutaway"}
          </button>
          <button
            type="button"
            onClick={() => setMode2D((m) => !m)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141F30] px-2.5 py-1.5 text-[11px] font-medium text-[#F5F7FA] hover:border-[#41D9FF]/40"
          >
            <Eye className="h-3.5 w-3.5 text-[#41D9FF]" />
            {mode2D ? "Switch to 3D" : "2D Fallback"}
          </button>
        </div>
      </div>

      {/* Stage selector */}
      <div className="grid grid-cols-3 border-b border-white/[0.06] bg-[#0B111C]">
        {(Object.keys(STAGE_INFO) as BeadStage[]).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setStage(k)}
            className={`px-3 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              stage === k
                ? "border-[#41D9FF] text-[#41D9FF] bg-[#141F30]/60"
                : "border-transparent text-[#AAB6C6] hover:text-white"
            }`}
          >
            {STAGE_INFO[k].label}
          </button>
        ))}
      </div>

      {/* Viewport */}
      <div className="relative h-[320px] sm:h-[360px] w-full bg-[#070B12]">
        {mode2D ? (
          <div className="h-full p-4 flex items-center justify-center">
            <EpsVisualCard assetKey={current.assetKey} className="max-w-md w-full" showCaption={false} />
          </div>
        ) : (
          <WebGLErrorBoundary
            fallback={
              <div className="h-full p-4 flex flex-col items-center justify-center gap-2">
                <EpsVisualCard assetKey={current.assetKey} className="max-w-md w-full" showCaption={false} />
                <p className="text-[11px] text-[#AAB6C6]">
                  2D fallback active (WebGL unavailable on this device).
                </p>
              </div>
            }
          >
            <EpsBeadCanvas stage={stage} cutaway={cutaway} />
          </WebGLErrorBoundary>
        )}

        <div className="pointer-events-none absolute left-3 bottom-3 rounded-lg bg-[#070B12]/85 border border-white/10 px-3 py-2 max-w-sm">
          <p className="text-xs font-semibold text-[#F5F7FA]">{current.title}</p>
          <p className="text-[11px] text-[#AAB6C6] mt-0.5">{current.detail}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setStage("pre_expanded");
            setCutaway(false);
          }}
          className="absolute right-3 bottom-3 rounded-lg border border-white/10 bg-[#141F30]/90 p-2 text-[#AAB6C6] hover:text-white"
          title="Reset Inspector"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
