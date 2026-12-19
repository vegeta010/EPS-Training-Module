"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, IdCard, ArrowRight, ShieldCheck, Layers, Cpu, Award } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next");

  const [employeeId, setEmployeeId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        setLoading(false);
        return;
      }
      router.push(nextUrl || data.redirectTo || "/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach authentication server.");
      setLoading(false);
    }
  }

  function fillDemo(type: "employee" | "admin" | "manager") {
    if (type === "employee") {
      setEmployeeId("EMP-2026-0104");
      setEmail("aarav.sharma@demo.epack.local");
      setPassword("DemoEmployee!2026");
    } else if (type === "admin") {
      setEmployeeId("ADM-2026-0001");
      setEmail("admin@demo.epack.local");
      setPassword("DemoAdmin!2026");
    } else {
      setEmployeeId("MGR-2026-0030");
      setEmail("manager.prod@demo.epack.local");
      setPassword("DemoManager!2026");
    }
    setError(null);
  }

  return (
    <div className="min-h-screen bg-[#070B12] text-[#F5F7FA] grid lg:grid-cols-12 industrial-grid">
      {/* Left Industrial Hero Column */}
      <div className="hidden lg:flex lg:col-span-7 flex-col justify-between p-12 border-r border-white/[0.07] bg-[#0B111C]/85 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-40 -left-40 h-[480px] w-[480px] rounded-full opacity-20 blur-3xl"
          style={{ background: "radial-gradient(circle, #246BFD, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute bottom-0 right-0 h-[360px] w-[360px] rounded-full opacity-15 blur-3xl"
          style={{ background: "radial-gradient(circle, #41D9FF, transparent 70%)" }}
        />

        <div className="relative z-10">
          <BrandLogo showSlotTag />
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#41D9FF]/30 bg-[#141F30] px-3.5 py-1.5 text-xs font-mono text-[#41D9FF]">
            <span className="h-2 w-2 rounded-full bg-[#25C481]" />
            INDUSTRIAL LEARNING & CERTIFICATION ECOSYSTEM
          </div>

          <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.12] text-[#F5F7FA]">
            Learn the Material.
            <br />
            Master the Process.
            <br />
            <span className="text-[#41D9FF]">Shape the Future.</span>
          </h1>

          <p className="text-sm text-[#AAB6C6] leading-relaxed max-w-lg">
            From your first day to process excellence. Interactive EPS material simulations,
            guided video lessons, mission-based assessments, and verifiable employee certifications
            built for EPACK Petrochem teams.
          </p>

          <div className="grid grid-cols-3 gap-4 pt-4">
            {[
              { icon: Layers, title: "9 Mastery Levels", sub: "Structured EPS roadmap" },
              { icon: Cpu, title: "3D & Interactive", sub: "Beads, factory & games" },
              { icon: Award, title: "QR Certificates", sub: "Server-verified scores" },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-xl border border-white/[0.08] bg-[#141F30]/85 p-4"
                >
                  <Icon className="h-5 w-5 text-[#41D9FF] mb-2" />
                  <p className="text-xs font-semibold text-[#F5F7FA]">{feat.title}</p>
                  <p className="text-[11px] text-[#AAB6C6] mt-0.5">{feat.sub}</p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-[#AAB6C6] border-t border-white/[0.07] pt-6">
          <span>EPACK Petrochem • Internal Training Platform</span>
          <span className="font-mono text-[11px] text-[#41D9FF]/80">RBAC + AUDIT PROTECTED</span>
        </div>
      </div>

      {/* Right Authentication Form Column */}
      <div className="lg:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden mb-6">
            <BrandLogo showSlotTag />
          </div>

          <div className="panel-surface rounded-2xl p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F5F7FA]">
                Employee Sign In
              </h2>
              <p className="mt-1 text-xs text-[#AAB6C6]">
                Authenticate with your Employee ID, corporate email, and password.
              </p>
            </div>

            {error && (
              <div className="rounded-xl border border-[#FF5D68]/35 bg-[#FF5D68]/10 px-4 py-3 text-xs text-[#FF5D68]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="employeeId"
                  className="block text-xs font-medium text-[#AAB6C6] mb-1.5"
                >
                  Employee ID
                </label>
                <div className="relative">
                  <IdCard className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB6C6]" />
                  <input
                    id="employeeId"
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="e.g. EMP-2026-0104"
                    className="w-full rounded-xl border border-white/10 bg-[#070B12] pl-10 pr-3.5 py-2.5 text-sm font-mono text-[#F5F7FA] placeholder-[#AAB6C6]/45 focus:border-[#41D9FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-[#AAB6C6] mb-1.5"
                >
                  Corporate Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB6C6]" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@demo.epack.local"
                    className="w-full rounded-xl border border-white/10 bg-[#070B12] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder-[#AAB6C6]/45 focus:border-[#41D9FF] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="password" className="text-xs font-medium text-[#AAB6C6]">
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[#41D9FF] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB6C6]" />
                  <input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-white/10 bg-[#070B12] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F7FA] placeholder-[#AAB6C6]/45 focus:border-[#41D9FF] focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#246BFD] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1C5CE5] transition-colors disabled:opacity-50"
              >
                {loading ? "Authenticating..." : "Enter EPACK EPS Academy"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Clearly labelled Demo Quick-Fill Panel */}
            <div className="border-t border-white/10 pt-5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#FFB547]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Demo Accounts (Local Testing)
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo("employee")}
                  className="rounded-lg border border-white/10 bg-[#101827] px-2.5 py-2 text-[11px] font-medium text-[#F5F7FA] hover:border-[#41D9FF]/50"
                >
                  Demo Employee
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("admin")}
                  className="rounded-lg border border-white/10 bg-[#101827] px-2.5 py-2 text-[11px] font-medium text-[#F5F7FA] hover:border-[#41D9FF]/50"
                >
                  Super Admin
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo("manager")}
                  className="rounded-lg border border-white/10 bg-[#101827] px-2.5 py-2 text-[11px] font-medium text-[#F5F7FA] hover:border-[#41D9FF]/50"
                >
                  Dept Manager
                </button>
              </div>
              <p className="text-[11px] text-[#AAB6C6] leading-relaxed">
                Employee: <code className="text-[#41D9FF]">EMP-2026-0104</code> /{" "}
                <code className="text-[#41D9FF]">DemoEmployee!2026</code>
                <br />
                Admin: <code className="text-[#41D9FF]">ADM-2026-0001</code> /{" "}
                <code className="text-[#41D9FF]">DemoAdmin!2026</code>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#070B12]" />}>
      <LoginFormInner />
    </Suspense>
  );
}
