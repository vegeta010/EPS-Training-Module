"use client";

import React, { Component, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { Factory, ShieldAlert, PlayCircle, Eye, CheckCircle2 } from "lucide-react";
import { EDUCATIONAL_FACTORY_ZONES } from "./Factory3DCanvas";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";

const Factory3DCanvas = dynamic(() => import("./Factory3DCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs font-mono text-[#41D9FF]">
      Loading 3D Educational Factory Environment...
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

export function Factory3DExplorer() {
  const [selectedId, setSelectedId] = useState(EDUCATIONAL_FACTORY_ZONES[0].id);
  const [inspected, setInspected] = useState<string[]>([EDUCATIONAL_FACTORY_ZONES[0].id]);
  const [mode2D, setMode2D] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setMode2D(true);
    }
  }, []);

  function selectZone(id: string) {
    setSelectedId(id);
    setInspected((prev) => (prev.includes(id) ? prev : [...prev, id]));
  }

  const activeZone =
    EDUCATIONAL_FACTORY_ZONES.find((z) => z.id === selectedId) ||
    EDUCATIONAL_FACTORY_ZONES[0];

  const fallback2D = (
    <div className="h-full p-5 grid grid-cols-2 sm:grid-cols-3 gap-3 content-center bg-[#070B12]">
      {EDUCATIONAL_FACTORY_ZONES.map((z) => {
        const active = z.id === selectedId;
        const seen = inspected.includes(z.id);
        return (
          <button
            key={z.id}
            type="button"
            onClick={() => selectZone(z.id)}
            className={`rounded-xl p-3.5 text-left border transition-all ${
              active
                ? "border-[#41D9FF] bg-[#1A2940]"
                : "border-white/10 bg-[#141F30] hover:border-[#41D9FF]/40"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] text-[#41D9FF]">ZONE</span>
              {seen && <CheckCircle2 className="h-3.5 w-3.5 text-[#25C481]" />}
            </div>
            <p className="mt-1 text-xs font-semibold text-[#F5F7FA]">{z.name}</p>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="panel-surface rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#101827] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <Factory className="h-4 w-4 text-[#41D9FF]" />
          <div>
            <h3 className="text-sm font-semibold text-[#F5F7FA]">
              Interactive EPS Factory Explorer (Educational Placeholder)
            </h3>
            <p className="text-[11px] text-[#AAB6C6]">
              Click equipment zones to inspect purpose, learning points & safety • Inspected{" "}
              <span className="font-mono text-[#41D9FF]">
                {inspected.length}/{EDUCATIONAL_FACTORY_ZONES.length}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMode2D((m) => !m)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#141F30] px-3 py-1.5 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/40"
        >
          <Eye className="h-3.5 w-3.5 text-[#41D9FF]" />
          {mode2D ? "Switch to 3D Plant" : "2D Schematic Mode"}
        </button>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="lg:col-span-7 relative h-[340px] lg:h-[420px] bg-[#070B12] border-b lg:border-b-0 lg:border-r border-white/10">
          {mode2D ? (
            fallback2D
          ) : (
            <WebGLErrorBoundary fallback={fallback2D}>
              <Factory3DCanvas selectedId={selectedId} onSelect={selectZone} />
            </WebGLErrorBoundary>
          )}
          <div className="absolute left-3 top-3 rounded-lg border border-[#FFB547]/35 bg-[#070B12]/90 px-2.5 py-1 text-[10px] font-mono text-[#FFB547]">
            EDUCATIONAL PLACEHOLDER MODEL — PENDING EPACK FACILITY MEDIA
          </div>
          {/* Quick zone pills */}
          <div className="absolute left-3 right-3 bottom-3 flex flex-wrap gap-1.5">
            {EDUCATIONAL_FACTORY_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => selectZone(z.id)}
                className={`rounded-md px-2 py-1 text-[10px] font-medium border ${
                  z.id === selectedId
                    ? "border-[#41D9FF] bg-[#246BFD] text-white"
                    : "border-white/10 bg-[#0B1220]/90 text-[#AAB6C6] hover:text-white"
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>
        </div>

        {/* Inspection Drawer */}
        <div className="lg:col-span-5 p-5 space-y-4 bg-[#0D1524]">
          <EpsVisualCard assetKey={activeZone.assetKey} showCaption={false} />
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#41D9FF]">
              SELECTED EQUIPMENT STATION
            </p>
            <h4 className="font-display text-lg font-bold text-[#F5F7FA] mt-0.5">
              {activeZone.name}
            </h4>
            <p className="text-xs text-[#AAB6C6] mt-1 leading-relaxed">
              {activeZone.purpose}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-[#F5F7FA]">Key Learning Points</p>
            <ul className="space-y-1 text-xs text-[#AAB6C6] list-disc pl-4">
              {activeZone.keyPoints.map((kp) => (
                <li key={kp}>{kp}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-[#FFB547]/25 bg-[#FFB547]/[0.07] p-3 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-[#FFB547]">
              <ShieldAlert className="h-3.5 w-3.5" /> Safety Note
            </div>
            <p className="mt-1 text-[#AAB6C6] leading-relaxed">{activeZone.safety}</p>
          </div>

          <Link
            href={activeZone.lessonUrl}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#246BFD] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
          >
            <PlayCircle className="h-4 w-4" />
            Open Related Training Lesson
          </Link>
        </div>
      </div>
    </div>
  );
}
