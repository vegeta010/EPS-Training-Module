"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Lock, CheckCircle2 } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";

function ResetPasswordInner() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<{ ok?: boolean; message?: string; error?: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirm) {
      setStatus({ error: "Passwords do not match." });
      return;
    }
    setLoading(true);
    const res = await fetch("/api/auth/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
    const data = await res.json();
    setStatus(res.ok ? { ok: true, message: data.message } : { error: data.error });
    setLoading(false);
  }

  return (
    <div className="min-h-screen bg-[#070B12] industrial-grid flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6">
        <BrandLogo showSlotTag />
        <div className="panel-surface rounded-2xl p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">
            Set New Password
          </h1>
          {status?.error && (
            <div className="rounded-xl border border-[#FF5D68]/35 bg-[#FF5D68]/10 p-3 text-xs text-[#FF5D68]">
              {status.error}
            </div>
          )}
          {status?.ok ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#25C481]/35 bg-[#25C481]/10 p-4 text-xs text-[#25C481] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" /> {status.message}
              </div>
              <Link
                href="/login"
                className="block w-full text-center rounded-xl bg-[#246BFD] py-2.5 text-sm font-semibold text-white"
              >
                Proceed to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#AAB6C6] mb-1.5">
                  New Password (minimum 8 characters)
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#AAB6C6]" />
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#070B12] pl-10 pr-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#41D9FF] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#AAB6C6] mb-1.5">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-sm text-[#F5F7FA] focus:border-[#41D9FF] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading || !token}
                className="w-full rounded-xl bg-[#246BFD] py-2.5 text-sm font-semibold text-white hover:bg-[#1C5CE5] disabled:opacity-50"
              >
                {loading ? "Updating Password..." : "Update Password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#070B12]" />}>
      <ResetPasswordInner />
    </Suspense>
  );
}
