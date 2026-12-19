"use client";

import React from "react";
import { EPS_VISUAL_CATALOG, type EpsVisualKey } from "./catalog";

export { EPS_VISUAL_CATALOG, type EpsVisualKey };

export function EpsVisualCard({
  assetKey,
  className = "",
  showCaption = true,
}: {
  assetKey: string;
  className?: string;
  showCaption?: boolean;
}) {
  const key = (
    EPS_VISUAL_CATALOG.some((c) => c.key === assetKey) ? assetKey : "eps_beads"
  ) as EpsVisualKey;
  const meta = EPS_VISUAL_CATALOG.find((c) => c.key === key)!;

  return (
    <div
      className={`overflow-hidden rounded-xl border border-white/10 bg-[#0B1220] flex flex-col ${className}`}
    >
      <div className="relative aspect-[16/10] w-full bg-[#070B12] flex items-center justify-center overflow-hidden">
        <EpsIllustrationSvg assetKey={key} />
        <span className="absolute left-2.5 top-2.5 rounded bg-[#070B12]/85 border border-[#41D9FF]/30 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-[#41D9FF]">
          {meta.disclaimer ? "EDUCATIONAL ILLUSTRATION" : "EPS MATERIAL VISUAL"}
        </span>
      </div>
      {showCaption && (
        <div className="p-3 border-t border-white/[0.06]">
          <p className="text-xs font-semibold text-[#F5F7FA]">{meta.title}</p>
          <p className="text-[11px] text-[#AAB6C6] mt-0.5">{meta.caption}</p>
          {meta.disclaimer && (
            <p className="text-[10px] text-[#FFB547]/90 mt-1">{meta.disclaimer}</p>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * High-craft matte industrial & scientific SVG renderer for all 20 required visuals.
 * EPS beads use matte stippled soft-off-white radial shading (never glossy pearls/bubbles).
 */
export function EpsIllustrationSvg({ assetKey }: { assetKey: EpsVisualKey }) {
  return (
    <svg
      viewBox="0 0 400 250"
      className="h-full w-full"
      role="img"
      aria-label={`EPS Visual: ${assetKey}`}
    >
      <defs>
        <pattern id="gridMinor" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(65,217,255,0.08)" strokeWidth="0.6" />
        </pattern>
        {/* Matte realistic EPS bead shading — soft dry ceramic/polymer white, NO glossy highlight */}
        <radialGradient id="matteEpsBead" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ECEFF4" />
          <stop offset="68%" stopColor="#D6DCE5" />
          <stop offset="100%" stopColor="#9FAAC0" />
        </radialGradient>
        <radialGradient id="rawResinBead" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#DDE6F2" />
          <stop offset="60%" stopColor="#A9B8CC" />
          <stop offset="100%" stopColor="#6D7E96" />
        </radialGradient>
        <linearGradient id="steelBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1B293F" />
          <stop offset="50%" stopColor="#2B4162" />
          <stop offset="100%" stopColor="#162336" />
        </linearGradient>
      </defs>

      <rect width="400" height="250" fill="#070B12" />
      <rect width="400" height="250" fill="url(#gridMinor)" />

      {/* 1 & 7: Realistic Matte EPS Beads / Pre-Expanded */}
      {(assetKey === "eps_beads" || assetKey === "pre_expanded") && (
        <g>
          {[
            [115, 130, 26], [162, 118, 28], [208, 132, 27], [254, 120, 25],
            [292, 140, 24], [142, 166, 26], [188, 174, 29], [238, 170, 27],
            [282, 178, 23], [185, 86, 23], [232, 88, 22], [136, 94, 21],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill="url(#matteEpsBead)" stroke="#8998B0" strokeWidth="1" />
              {/* Subtle closed-cell surface micro-facets */}
              <path
                d={`M ${cx - r * 0.45} ${cy - r * 0.1} L ${cx - r * 0.1} ${cy - r * 0.35} L ${cx + r * 0.3} ${cy - r * 0.05}`}
                fill="none"
                stroke="#B5C0D2"
                strokeWidth="0.7"
                opacity="0.65"
              />
              <circle cx={cx + r * 0.2} cy={cy + r * 0.25} r={r * 0.14} fill="none" stroke="#B5C0D2" strokeWidth="0.6" opacity="0.55" />
            </g>
          ))}
          <text x="200" y="232" textAnchor="middle" fill="#AAB6C6" fontSize="11" fontFamily="monospace">
            {assetKey === "pre_expanded" ? "PRE-EXPANDED MATTE CELLULAR SPHERES" : "EXPANDED POLYSTYRENE (EPS) BEADS"}
          </text>
        </g>
      )}

      {/* 2: EPS Bead Clusters */}
      {assetKey === "eps_clusters" && (
        <g>
          {[
            [160, 125, 22], [196, 116, 24], [232, 126, 22], [176, 156, 23],
            [214, 154, 24], [248, 158, 21], [140, 152, 20], [180, 92, 21],
            [216, 92, 21], [198, 184, 22], [160, 182, 19], [236, 184, 20],
          ].map(([cx, cy, r], i) => (
            <circle key={i} cx={cx} cy={cy} r={r} fill="url(#matteEpsBead)" stroke="#7F8FA8" strokeWidth="1.2" />
          ))}
          <circle cx="198" cy="138" r="82" fill="none" stroke="#41D9FF" strokeDasharray="4 4" strokeWidth="1" opacity="0.5" />
          <text x="200" y="236" textAnchor="middle" fill="#41D9FF" fontSize="10" fontFamily="monospace">
            INTER-BEAD PACKING CLUSTER
          </text>
        </g>
      )}

      {/* 3: Closed-Cell Cellular Structure */}
      {assetKey === "cellular_structure" && (
        <g>
          <circle cx="200" cy="122" r="88" fill="#101827" stroke="#41D9FF" strokeWidth="2" />
          <clipPath id="cellClip">
            <circle cx="200" cy="122" r="84" />
          </clipPath>
          <g clipPath="url(#cellClip)" stroke="#D9E2EC" strokeWidth="2.2" fill="#18263B">
            {[
              [145, 75], [185, 75], [225, 75], [265, 75],
              [125, 108], [165, 108], [205, 108], [245, 108], [285, 108],
              [145, 141], [185, 141], [225, 141], [265, 141],
              [165, 174], [205, 174], [245, 174],
            ].map(([x, y], idx) => (
              <polygon
                key={idx}
                points={`${x},${y - 20} ${x + 18},${y - 10} ${x + 18},${y + 10} ${x},${y + 20} ${x - 18},${y + 10} ${x - 18},${y - 10}`}
                fill={idx % 3 === 0 ? "#1C2E47" : "#152338"}
              />
            ))}
          </g>
          <line x1="255" y1="86" x2="312" y2="62" stroke="#41D9FF" strokeWidth="1.2" />
          <text x="316" y="64" fill="#41D9FF" fontSize="9.5" fontFamily="monospace">SEALED AIR</text>
          <text x="316" y="76" fill="#AAB6C6" fontSize="8.5" fontFamily="monospace">CELL WALL</text>
          <text x="200" y="234" textAnchor="middle" fill="#AAB6C6" fontSize="10" fontFamily="monospace">
            MAGNIFIED CLOSED-CELL MATRIX (CONCEPTUAL)
          </text>
        </g>
      )}

      {/* 4: Styrene Educational Diagram */}
      {assetKey === "styrene_diagram" && (
        <g>
          <polygon
            points="165,78 205,100 205,146 165,168 125,146 125,100"
            fill="#141F30"
            stroke="#41D9FF"
            strokeWidth="2.5"
          />
          <circle cx="165" cy="123" r="24" fill="none" stroke="#41D9FF" strokeWidth="1.4" strokeDasharray="5 3" />
          <line x1="205" y1="100" x2="245" y2="82" stroke="#F5F7FA" strokeWidth="2.4" />
          <line x1="245" y1="82" x2="290" y2="104" stroke="#246BFD" strokeWidth="4" />
          <circle cx="245" cy="82" r="9" fill="#246BFD" />
          <circle cx="290" cy="104" r="9" fill="#41D9FF" />
          <text x="245" y="66" textAnchor="middle" fill="#F5F7FA" fontSize="10" fontFamily="monospace">CH</text>
          <text x="292" y="128" textAnchor="middle" fill="#41D9FF" fontSize="10" fontFamily="monospace">CH2</text>
          <text x="200" y="226" textAnchor="middle" fill="#FFB547" fontSize="9.5" fontFamily="monospace">
            CONCEPTUAL MONOMER SCHEMATIC (NOT ATOMIC SCALE)
          </text>
        </g>
      )}

      {/* 5: Polymer Chain Illustration */}
      {assetKey === "polymer_chain" && (
        <g>
          {[72, 136, 200, 264, 328].map((x, idx) => (
            <g key={x}>
              {idx < 4 && (
                <line x1={x + 18} y1="104" x2={x + 46} y2="104" stroke="#41D9FF" strokeWidth="3" />
              )}
              <circle cx={x} cy="104" r="17" fill="#141F30" stroke="#246BFD" strokeWidth="2.5" />
              <text x={x} y="108" textAnchor="middle" fill="#F5F7FA" fontSize="10" fontFamily="monospace">
                M{idx + 1}
              </text>
              <line x1={x} y1="121" x2={x} y2="146" stroke="#AAB6C6" strokeWidth="1.6" />
              <polygon
                points={`${x},146 ${x + 14},154 ${x + 14},170 ${x},178 ${x - 14},170 ${x - 14},154`}
                fill="#182942"
                stroke="#41D9FF"
                strokeWidth="1.4"
              />
            </g>
          ))}
          <text x="200" y="224" textAnchor="middle" fill="#AAB6C6" fontSize="9.5" fontFamily="monospace">
            REPEATING MONOMER BACKBONE — EDUCATIONAL MODEL
          </text>
        </g>
      )}

      {/* 6: Raw Material Beads */}
      {assetKey === "raw_material" && (
        <g>
          <path d="M 110 182 Q 200 96 290 182 Z" fill="#141F30" stroke="#2F4568" strokeWidth="1.5" />
          {[
            [155, 168], [170, 165], [185, 162], [200, 160], [215, 162], [230, 166], [245, 170],
            [168, 152], [183, 148], [198, 146], [214, 149], [228, 153],
            [184, 136], [200, 134], [215, 137], [198, 123],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="6.5" fill="url(#rawResinBead)" stroke="#556680" strokeWidth="0.8" />
          ))}
          <text x="200" y="226" textAnchor="middle" fill="#AAB6C6" fontSize="10" fontFamily="monospace">
            DENSE UNEXPANDED RESIN BEADS (RAW INPUT)
          </text>
        </g>
      )}

      {/* 8: Moulded EPS Products */}
      {assetKey === "moulded_eps" && (
        <g>
          {/* Isometric EPS thermal block */}
          <polygon points="90,115 200,72 310,115 200,158" fill="#E3E8F0" stroke="#8C9BB2" strokeWidth="1.5" />
          <polygon points="90,115 200,158 200,206 90,163" fill="#CBD4E1" stroke="#7E8EA6" strokeWidth="1.5" />
          <polygon points="310,115 200,158 200,206 310,163" fill="#B5C1D4" stroke="#70819A" strokeWidth="1.5" />
          {/* Subtle fused bead stipple lines */}
          {[125, 155, 185, 225, 255].map((x) => (
            <circle key={x} cx={x} cy={115} r="3" fill="none" stroke="#9EAAC0" strokeWidth="0.8" />
          ))}
          <text x="200" y="234" textAnchor="middle" fill="#41D9FF" fontSize="10" fontFamily="monospace">
            FUSED MOULDED EPS BLOCK / PROTECTIVE FORM
          </text>
        </g>
      )}

      {/* 9-16: Conceptual Industrial Plant Equipment */}
      {["reactor", "washing_unit", "centrifuge", "drying_unit", "coating_unit", "sieving_unit", "storage_silos", "packing_unit"].includes(assetKey) && (
        <g>
          {assetKey === "storage_silos" ? (
            <>
              {[105, 175, 245].map((x, idx) => (
                <g key={x}>
                  <rect x={x} y="65" width="48" height="106" rx="6" fill="url(#steelBody)" stroke="#41D9FF" strokeWidth="1.4" />
                  <polygon points={`${x},171 ${x + 48},171 ${x + 32},198 ${x + 16},198`} fill="#141F30" stroke="#41D9FF" strokeWidth="1.2" />
                  <text x={x + 24} y="122" textAnchor="middle" fill="#F5F7FA" fontSize="10" fontFamily="monospace">S-0{idx + 1}</text>
                </g>
              ))}
            </>
          ) : (
            <>
              <rect x="115" y="64" width="170" height="122" rx="14" fill="url(#steelBody)" stroke="#41D9FF" strokeWidth="1.8" />
              <rect x="135" y="84" width="130" height="58" rx="6" fill="#0B1220" stroke="#246BFD" strokeWidth="1.2" />
              <circle cx="165" cy="113" r="14" fill="none" stroke="#41D9FF" strokeWidth="2" />
              <line x1="165" y1="113" x2="174" y2="104" stroke="#41D9FF" strokeWidth="2" />
              <rect x="196" y="96" width="54" height="8" rx="2" fill="#25C481" />
              <rect x="196" y="110" width="42" height="8" rx="2" fill="#246BFD" />
              <rect x="196" y="124" width="48" height="8" rx="2" fill="#41D9FF" opacity="0.6" />
              {/* Pipes */}
              <path d="M 60 112 L 115 112 M 285 132 L 340 132" stroke="#41D9FF" strokeWidth="4" />
              <rect x="135" y="186" width="16" height="20" fill="#24354F" />
              <rect x="249" y="186" width="16" height="20" fill="#24354F" />
            </>
          )}
          <text x="200" y="232" textAnchor="middle" fill="#FFB547" fontSize="9.5" fontFamily="monospace">
            {assetKey.replace("_", " ").toUpperCase()} — PLACEHOLDER SCHEMATIC
          </text>
        </g>
      )}

      {/* 17: Factory Floor */}
      {assetKey === "factory_floor" && (
        <g>
          {[
            { x: 35, y: 78, w: 68, h: 64, label: "RAW" },
            { x: 118, y: 78, w: 72, h: 64, label: "EXPAND" },
            { x: 206, y: 78, w: 72, h: 64, label: "SILOS" },
            { x: 294, y: 78, w: 72, h: 64, label: "MOULD" },
          ].map((z, idx) => (
            <g key={z.label}>
              <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="8" fill="#141F30" stroke="#41D9FF" strokeWidth="1.5" />
              <text x={z.x + z.w / 2} y={z.y + 36} textAnchor="middle" fill="#F5F7FA" fontSize="10" fontFamily="monospace">
                {z.label}
              </text>
              {idx < 3 && (
                <line x1={z.x + z.w} y1={z.y + 32} x2={z.x + z.w + 15} y2={z.y + 32} stroke="#246BFD" strokeWidth="2.5" />
              )}
            </g>
          ))}
          <rect x="35" y="166" width="331" height="26" rx="4" fill="#101827" stroke="#25C481" strokeDasharray="5 4" />
          <text x="200" y="183" textAnchor="middle" fill="#25C481" fontSize="9.5" fontFamily="monospace">
            SAFE PEDESTRIAN CORRIDOR & QC LANE
          </text>
          <text x="200" y="230" textAnchor="middle" fill="#FFB547" fontSize="9.5" fontFamily="monospace">
            EDUCATIONAL PLANT OVERVIEW (NOT OFFICIAL EPACK LAYOUT)
          </text>
        </g>
      )}

      {/* 18: Quality Inspection */}
      {assetKey === "quality_inspection" && (
        <g>
          <rect x="95" y="84" width="145" height="96" rx="6" fill="#D4DCE8" stroke="#8595AE" strokeWidth="2" />
          <circle cx="242" cy="126" r="38" fill="#0B1220" fillOpacity="0.65" stroke="#41D9FF" strokeWidth="3" />
          <line x1="270" y1="154" x2="306" y2="190" stroke="#41D9FF" strokeWidth="6" strokeLinecap="round" />
          <path d="M 228 126 L 238 136 L 258 114" fill="none" stroke="#25C481" strokeWidth="3.5" strokeLinecap="round" />
          <text x="200" y="230" textAnchor="middle" fill="#AAB6C6" fontSize="10" fontFamily="monospace">
            VISUAL & DIMENSIONAL QC INSPECTION
          </text>
        </g>
      )}

      {/* 19: Safety Equipment */}
      {assetKey === "safety_equipment" && (
        <g>
          <path d="M 200 54 L 262 78 L 254 146 C 248 176 226 196 200 206 C 174 196 152 176 146 146 L 138 78 Z" fill="#141F30" stroke="#25C481" strokeWidth="2.5" />
          <path d="M 180 128 L 194 142 L 224 108" fill="none" stroke="#25C481" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <text x="200" y="232" textAnchor="middle" fill="#25C481" fontSize="10" fontFamily="monospace">
            PPE READINESS & EHS SAFETY FIRST
          </text>
        </g>
      )}

      {/* 20: EPS Applications */}
      {assetKey === "eps_applications" && (
        <g>
          {[
            { x: 46, title: "PACKAGING", sub: "Shock Buffer" },
            { x: 152, title: "COLD CHAIN", sub: "Thermal Box" },
            { x: 258, title: "INSULATION", sub: "Wall Panel" },
          ].map((app) => (
            <g key={app.title}>
              <rect x={app.x} y="76" width="96" height="104" rx="10" fill="#141F30" stroke="#246BFD" strokeWidth="1.5" />
              <rect x={app.x + 18} y="94" width="60" height="36" rx="4" fill="#DCE3EE" />
              <text x={app.x + 48} y="150" textAnchor="middle" fill="#41D9FF" fontSize="9.5" fontFamily="monospace">
                {app.title}
              </text>
              <text x={app.x + 48} y="166" textAnchor="middle" fill="#AAB6C6" fontSize="8.5">
                {app.sub}
              </text>
            </g>
          ))}
          <text x="200" y="230" textAnchor="middle" fill="#AAB6C6" fontSize="10" fontFamily="monospace">
            KEY EPS INDUSTRIAL APPLICATIONS
          </text>
        </g>
      )}
    </svg>
  );
}
