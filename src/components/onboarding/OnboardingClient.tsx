"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  PlayCircle,
  Gamepad2,
  Award,
  ArrowRight,
  Calendar,
  Building2,
  IdCard,
  Briefcase,
  Layers,
  Target,
} from "lucide-react";
import type { AuthUser } from "@/lib/auth/session";
import type { BannerState } from "@/lib/governance";
import { formatDisplayDate } from "@/lib/format-date";
import { DemoBanner } from "@/components/ui/Primitives";

const TOUR_STEPS = [
  {
    icon: PlayCircle,
    title: "1. Watch Guided Video Lessons",
    body: "Each level opens with focused industrial video lessons featuring captions, key learning points, transcripts, and automatic playback resume.",
  },
  {
    icon: Gamepad2,
    title: "2. Practice with Simulations & Games",
    body: "Reinforce concepts through 3D EPS cellular explorers, interactive factory walkthroughs, drag-and-drop exercises, puzzles, and workplace scenarios.",
  },
  {
    icon: CheckCircle2,
    title: "3. Pass Knowledge Checks & Unlock Levels",
    body: "Complete assessments to earn server-verified XP, unlock Badges, and progress sequentially from Level 01 (EPS Foundation) through Level 09 (Final Certification).",
  },
  {
    icon: Award,
    title: "4. Earn Verifiable Certificates",
    body: "Passing assigned programmes generates a downloadable PDF Certificate complete with a unique verification ID and QR code.",
  },
];

export function OnboardingClient({
  user,
  banner,
}: {
  user: AuthUser;
  banner: BannerState;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  async function finishOnboarding(destination = "/dashboard") {
    setSubmitting(true);
    await fetch("/api/onboarding", { method: "POST" });
    router.push(destination);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <DemoBanner show={banner.show} title={banner.title} message={banner.message} />

      {/* Hero Personalised Welcome Banner */}
      <div className="panel-surface rounded-2xl p-6 sm:p-8 relative overflow-hidden">
        <div
          className="pointer-events-none absolute right-0 top-0 h-64 w-64 opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #41D9FF, transparent 70%)" }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
              EMPLOYEE ONBOARDING PORTAL
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F5F7FA]">
              Welcome to EPACK EPS Academy, {user.fullName}.
            </h1>
            <p className="text-sm text-[#AAB6C6]">
              Your learning journey starts here. Review your assigned training profile below and
              walk through how the academy operates before starting Level 01.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => finishOnboarding("/courses/level-01-company-eps-foundation")}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-50"
            >
              Start Level 01 Now
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => finishOnboarding("/dashboard")}
              disabled={submitting}
              className="rounded-xl border border-white/15 bg-[#101827] px-4 py-3 text-sm font-medium text-[#F5F7FA] hover:border-[#41D9FF]/40"
            >
              Skip to Dashboard
            </button>
          </div>
        </div>

        {/* Employee Personalised Profile Grid (Strictly Own Information) */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { icon: IdCard, label: "Employee ID", value: user.employeeCode, mono: true },
            { icon: Building2, label: "Department", value: user.departmentName },
            { icon: Briefcase, label: "Designation", value: user.designation },
            {
              icon: Calendar,
              label: "Joining Date",
              value: formatDisplayDate(user.joiningDate),
              mono: true,
            },
            {
              icon: Target,
              label: "Assigned Training Programme",
              value: user.assignedPathTitle || "Common Onboarding & EPS Foundation",
            },
            {
              icon: Calendar,
              label: "Completion Deadline",
              value: user.trainingDeadline
                ? formatDisplayDate(user.trainingDeadline)
                : "Not scheduled",
              mono: true,
            },
            {
              icon: Layers,
              label: "Current Learning Level",
              value: `LEVEL ${String(user.currentLevelNumber).padStart(2, "0")}`,
              mono: true,
            },
            {
              icon: Award,
              label: "Academy Experience",
              value: `${user.totalXp} XP • ${user.currentStreak}d Streak`,
              mono: true,
            },
          ].map((meta) => {
            const Icon = meta.icon;
            return (
              <div
                key={meta.label}
                className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-4"
              >
                <div className="flex items-center gap-2 text-[11px] text-[#AAB6C6]">
                  <Icon className="h-3.5 w-3.5 text-[#41D9FF]" />
                  {meta.label}
                </div>
                <p
                  className={`mt-1.5 text-sm font-semibold text-[#F5F7FA] ${
                    meta.mono ? "font-mono" : ""
                  }`}
                >
                  {meta.value}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Optional Interactive 4-Step Academy Walkthrough */}
      <div className="panel-surface rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
              How EPACK EPS Academy Works
            </h2>
            <p className="text-xs text-[#AAB6C6]">
              Quick interactive introduction (+50 XP onboarding completion bonus)
            </p>
          </div>
          <span className="font-mono text-xs text-[#41D9FF]">
            Step {step + 1} of {TOUR_STEPS.length}
          </span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TOUR_STEPS.map((item, idx) => {
            const Icon = item.icon;
            const active = idx === step;
            const done = idx < step;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => setStep(idx)}
                className={`flex flex-col items-start justify-start h-full text-left rounded-xl p-4 border transition-all ${
                  active
                    ? "border-[#41D9FF] bg-[#1A2940]"
                    : done
                      ? "border-[#25C481]/40 bg-[#101827]"
                      : "border-white/10 bg-[#0B1220] hover:border-white/20"
                }`}
              >
                <Icon
                  className={`h-5 w-5 mb-3 ${
                    active ? "text-[#41D9FF]" : done ? "text-[#25C481]" : "text-[#AAB6C6]"
                  }`}
                />
                <h3 className="text-sm font-semibold text-[#F5F7FA]">{item.title}</h3>
                <p className="mt-1.5 text-xs text-[#AAB6C6] leading-relaxed">{item.body}</p>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded-lg border border-white/10 px-4 py-2 text-xs font-medium text-[#AAB6C6] hover:text-white disabled:opacity-40"
          >
            Previous
          </button>

          {step < TOUR_STEPS.length - 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
            >
              Next Step <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => finishOnboarding("/dashboard")}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#25C481] px-5 py-2.5 text-xs font-bold text-[#070B12] hover:bg-[#20B073]"
            >
              Complete Onboarding & Claim +50 XP
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
