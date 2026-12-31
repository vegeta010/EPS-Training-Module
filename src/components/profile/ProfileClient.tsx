"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Save, CheckCircle2 } from "lucide-react";
import type { AuthUser } from "@/lib/auth/session";
import { formatDisplayDate } from "@/lib/format-date";

export function ProfileClient({ user }: { user: AuthUser }) {
  const router = useRouter();
  const [lang, setLang] = useState<"en" | "hi">(user.preferredLanguage);
  const [reducedMotion, setReducedMotion] = useState(user.reducedMotion);
  const [prefMsg, setPrefMsg] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdMsg, setPwdMsg] = useState<{ ok?: boolean; text: string } | null>(null);

  async function savePreferences(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredLanguage: lang, reducedMotion }),
    });
    if (res.ok) {
      setPrefMsg("Preferences saved.");
      router.refresh();
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdMsg(null);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setPwdMsg({ ok: true, text: data.message });
      setCurrentPassword("");
      setNewPassword("");
    } else {
      setPwdMsg({ ok: false, text: data.error || "Password update failed." });
    }
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6">
      {/* Employee Identity Card */}
      <div className="lg:col-span-6 panel-surface rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#246BFD]/25 border border-[#41D9FF]/35 font-mono text-lg font-bold text-[#41D9FF]">
            {user.avatarInitials}
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">{user.fullName}</h2>
            <p className="text-xs text-[#AAB6C6]">
              {user.designation} • {user.roleName}
            </p>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          {[
            ["Employee ID", user.employeeCode],
            ["Corporate Email", user.email],
            ["Department", user.departmentName],
            ["Joining Date", formatDisplayDate(user.joiningDate)],
            ["Assigned Programme", user.assignedPathTitle || "Common Foundation"],
            ["Training Deadline", user.trainingDeadline ? formatDisplayDate(user.trainingDeadline) : "Unscheduled"],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl border border-white/[0.08] bg-[#0B1220] p-3.5">
              <p className="text-[10px] font-mono text-[#AAB6C6]">{k}</p>
              <p className="mt-1 font-semibold text-[#F5F7FA] break-all">{v}</p>
            </div>
          ))}
        </div>

        <form onSubmit={savePreferences} className="space-y-4 pt-3 border-t border-white/10">
          <h3 className="text-sm font-semibold text-[#F5F7FA]">Accessibility & Companion Preferences</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#AAB6C6] mb-1">AI Companion Language</label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as "en" | "hi")}
                className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]"
              >
                <option value="en">English</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <label className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#F5F7FA] cursor-pointer">
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="accent-[#41D9FF]"
              />
              Prefer Reduced Motion & 2D Views
            </label>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#25C481]">{prefMsg}</span>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-4 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" /> Save Preferences
            </button>
          </div>
        </form>
      </div>

      {/* Password Security Panel */}
      <div className="lg:col-span-6 panel-surface rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-[#41D9FF]" />
          <h2 className="font-display text-lg font-bold text-[#F5F7FA]">Account Security</h2>
        </div>

        <form onSubmit={changePassword} className="space-y-4">
          <div>
            <label className="block text-xs text-[#AAB6C6] mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#AAB6C6] mb-1.5">
              New Password (minimum 8 characters)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2.5 text-xs text-[#F5F7FA]"
            />
          </div>

          {pwdMsg && (
            <div
              className={`rounded-xl border p-3 text-xs flex items-center gap-2 ${
                pwdMsg.ok
                  ? "border-[#25C481]/40 bg-[#25C481]/10 text-[#25C481]"
                  : "border-[#FF5D68]/40 bg-[#FF5D68]/10 text-[#FF5D68]"
              }`}
            >
              {pwdMsg.ok && <CheckCircle2 className="h-4 w-4" />}
              {pwdMsg.text}
            </div>
          )}

          <button
            type="submit"
            className="rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
          >
            Update Password
          </button>
        </form>
      </div>
    </div>
  );
}
