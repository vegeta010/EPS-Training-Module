"use client";

import React from "react";

interface BrandLogoProps {
  compact?: boolean;
  showSlotTag?: boolean;
}

export function BrandLogo({ compact = false, showSlotTag = true }: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      {/* Custom Geometric Cellular-Hex Emblem (Academy Identity — does NOT invent official EPACK corporate logo) */}
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#141F30] border border-[#41D9FF]/30 shadow-[0_0_24px_rgba(36,107,253,0.22)]">
        <svg viewBox="0 0 40 40" className="h-7 w-7" aria-hidden="true">
          <defs>
            <linearGradient id="epackCellGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#41D9FF" />
              <stop offset="100%" stopColor="#246BFD" />
            </linearGradient>
          </defs>
          <polygon
            points="20,3 35,11.5 35,28.5 20,37 5,28.5 5,11.5"
            fill="none"
            stroke="url(#epackCellGrad)"
            strokeWidth="2.2"
          />
          <circle cx="20" cy="14" r="3.4" fill="#F5F7FA" fillOpacity="0.9" />
          <circle cx="14.2" cy="24" r="3.4" fill="#41D9FF" fillOpacity="0.85" />
          <circle cx="25.8" cy="24" r="3.4" fill="#246BFD" fillOpacity="0.95" />
          <circle cx="20" cy="20.6" r="1.9" fill="#F5F7FA" fillOpacity="0.7" />
        </svg>
      </div>
      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-[0.08em] text-[#F5F7FA] uppercase">
              EPACK EPS ACADEMY
            </span>
          </div>
          {showSlotTag ? (
            <div className="mt-0.5 inline-flex items-center gap-1.5 text-[10px] font-mono tracking-wider text-[#41D9FF]/80">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#41D9FF]" />
              APPROVED EPACK LOGO SLOT
            </div>
          ) : (
            <p className="text-[11px] leading-snug text-[#AAB6C6]">
              Learn the Material.
              <br />
              Master the Process.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
