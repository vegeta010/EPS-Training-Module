"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    message?: string;
    devNotice?: string;
    devResetLink?: string | null;
    error?: string;
  } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setResult(res.ok ? data : { error: data.error || "Request failed." });
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#070B12] industrial-grid flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <BrandLogo showSlotTag />
        <div className="panel-surface rounded-2xl p-8 space-y-5">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">
              Reset Academy Password
            </h1>
            <p className="mt-1 text-xs text-[#AAB6C6]">
              Enter your registered corporate email to receive a time-limited reset link.
            </p>
          </div>

          {result?.error && (
            <div className="rounded-xl border border-[#FF5D68]/35 bg-[#FF5D68]/10 p-3 text-xs text-[#FF5D68]">
              {result.error}
            </div>
          )}

          {result?.message && (
            <div className="rounded-xl border border-[#25C481]/35 bg-[#25C481]/10 p-4 space-y-2 text-xs text-[#F5F7FA]">
              <div className="flex items-center gap-2 font-semibold text-[#25C481]">
                <CheckCircle2 className="h-4 w-4" /> Reset Link Generated
              </div>
              <p className="text-[#AAB6C6]">{result.message}</p>
              {result.devResetLink && (
                <div className="pt-2 border-t border-white/10">
                  <p className="text-[#FFB547] mb-1">{result.devNotice}</p>
                  <Link
                    href={result.devResetLink}
                    className="inline-block font-mono text-[#41D9FF] underline break-all"
                  >
                    Open Password Reset Page (Development Only)
                  </Link>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[#AAB6C6] mb-1.5">
                Corporate Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB6C6]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav.sharma@demo.epack.local"
                  className="w-full rounded-xl border border-white/10 bg-[#070B12] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#41D9FF] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#246BFD] py-2.5 text-sm font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-50"
            >
              {loading ? "Generating Reset Link..." : "Request Password Reset"}
            </button>
          </form>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs text-[#AAB6C6] hover:text-[#41D9FF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
