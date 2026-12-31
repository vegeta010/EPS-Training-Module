import React from "react";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner } from "@/components/ui/Primitives";
import { getCurriculumBannerState } from "@/lib/governance";
import { EpsBeadViewport } from "@/components/three/EpsBeadViewport";
import { Factory3DExplorer } from "@/components/three/Factory3DExplorer";
import { EpsVisualCard } from "@/components/visuals/EpsVisuals";
import { EPS_VISUAL_CATALOG } from "@/components/visuals/catalog";

export const dynamic = "force-dynamic";

export default async function SimulationPage() {
  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner
          show={banner.show}
          title="INTERACTIVE 3D / 2D SIMULATION LAB"
          message="Educational 3D material visualizations and placeholder factory station layout. All machines are clearly marked educational models pending approved EPACK facility media and SOPs."
        />

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            MANUFACTURING SIMULATION & VISUAL ASSET LIBRARY
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            3D EPS Material & Factory Explorer
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Inspect realistic matte closed-cell EPS beads across transformation stages, explore
            conceptual plant zones in 3D or 2D schematic mode, and browse the complete 20-subject
            industrial visual library.
          </p>
        </div>

        <Factory3DExplorer />

        <EpsBeadViewport />

        {/* Complete 20-Subject Industrial Visual Asset Library */}
        <section className="space-y-4 pt-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
              EPS Industrial Visual Asset Library ({EPS_VISUAL_CATALOG.length} Reference Visuals)
            </h2>
            <p className="text-xs text-[#AAB6C6]">
              Original matte industrial visuals used across lessons, interactive activities, games,
              and image-based assessments.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EPS_VISUAL_CATALOG.map((item) => (
              <EpsVisualCard key={item.key} assetKey={item.key} />
            ))}
          </div>
        </section>
      </div>
    </AuthenticatedShell>
  );
}
