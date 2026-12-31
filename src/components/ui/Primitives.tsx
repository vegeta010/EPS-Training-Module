import React from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";

export function DemoBanner({
  show = true,
  title = "CURRICULUM REVIEW ACTIVE",
  message = "EP01–EP14 animated Hindi videos are loaded (EP03–14 are review drafts). Official EPACK SOPs, approved technical limits, and sign-offs are pending review in Admin Studio.",
  compact = false,
}: {
  show?: boolean;
  title?: string;
  message?: string;
  compact?: boolean;
}) {
  if (!show) return null;
  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-[#FFB547]/30 bg-[#FFB547]/10 px-3 py-1 text-xs font-medium text-[#FFB547]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        <span>{title}</span>
      </div>
    );
  }
  return (
    <div className="flex items-start gap-3 rounded-xl border border-[#FFB547]/25 bg-[#FFB547]/[0.07] px-4 py-3 text-xs text-[#F5F7FA]">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FFB547]" />
      <div className="leading-relaxed">
        <span className="font-mono font-semibold uppercase tracking-wider text-[#FFB547]">
          {title}:{" "}
        </span>
        <span className="text-[#AAB6C6]">{message}</span>
      </div>
    </div>
  );
}

export function StatusPill({
  variant = "info",
  children,
}: {
  variant?: "info" | "success" | "warning" | "error" | "muted" | "cyan";
  children: React.ReactNode;
}) {
  const styles: Record<string, string> = {
    info: "border-[#246BFD]/35 bg-[#246BFD]/15 text-[#7CA8FF]",
    cyan: "border-[#41D9FF]/35 bg-[#41D9FF]/12 text-[#41D9FF]",
    success: "border-[#25C481]/35 bg-[#25C481]/12 text-[#25C481]",
    warning: "border-[#FFB547]/35 bg-[#FFB547]/12 text-[#FFB547]",
    error: "border-[#FF5D68]/35 bg-[#FF5D68]/12 text-[#FF5D68]",
    muted: "border-white/10 bg-white/5 text-[#AAB6C6]",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${styles[variant]}`}
    >
      {children}
    </span>
  );
}

export function ProgressRing({
  percent,
  size = 88,
  stroke = 7,
  label,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(245,247,250,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#41D9FF"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-base font-bold text-[#F5F7FA]">{clamped}%</span>
        {label && <span className="text-[10px] text-[#AAB6C6]">{label}</span>}
      </div>
    </div>
  );
}

export function GovernanceBadge({ status }: { status: string }) {
  if (status === "approved") {
    return (
      <StatusPill variant="success">
        <ShieldCheck className="h-3 w-3" /> EPACK Approved
      </StatusPill>
    );
  }
  if (status === "draft") {
    return <StatusPill variant="muted">Draft</StatusPill>;
  }
  return <StatusPill variant="warning">Pending EPACK Approval</StatusPill>;
}
