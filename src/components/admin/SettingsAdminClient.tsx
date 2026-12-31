"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Shield, CheckCircle2, Save } from "lucide-react";
import { formatDisplayDateTime } from "@/lib/format-date";

export function SettingsAdminClient({
  leaderboardEnabled,
  aiConfig,
  roles,
  departments,
  auditLogs,
}: {
  leaderboardEnabled: boolean;
  aiConfig: { enabled: boolean; hindi_enabled: boolean; strict_approved_only: boolean };
  roles: Array<{ code: string; name: string; description: string; permissions_json: string }>;
  departments: Array<{ id: string; name: string }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entity_type: string;
    actor_email: string | null;
    ip_address: string | null;
    created_at: string;
  }>;
}) {
  const router = useRouter();
  const [lb, setLb] = useState(leaderboardEnabled);
  const [ai, setAi] = useState(aiConfig);
  const [msg, setMsg] = useState<string | null>(null);

  const [bTitle, setBTitle] = useState("");
  const [bMessage, setBMessage] = useState("");
  const [bDept, setBDept] = useState("");
  const [bType, setBType] = useState<"deadline" | "assignment" | "system">("deadline");

  async function saveToggles() {
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_setting",
        key: "leaderboard_enabled",
        value: { enabled: lb },
      }),
    });
    await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_setting",
        key: "ai_companion_config",
        value: ai,
      }),
    });
    setMsg("Platform governance settings saved.");
    router.refresh();
  }

  async function sendBroadcast(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "broadcast_notification",
        title: bTitle,
        message: bMessage,
        type: bType,
        departmentId: bDept || null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setMsg(`Notification broadcast delivered to ${data.recipients} employee(s).`);
      setBTitle("");
      setBMessage("");
      router.refresh();
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-[#25C481]/40 bg-[#25C481]/10 px-4 py-3 text-xs text-[#25C481] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> {msg}
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Feature Toggles */}
        <div className="panel-surface rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-bold text-[#F5F7FA]">
            Platform Feature & Safety Toggles
          </h2>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] p-3.5 text-xs cursor-pointer">
            <span>Enable Academy Leaderboards</span>
            <input type="checkbox" checked={lb} onChange={(e) => setLb(e.target.checked)} className="accent-[#41D9FF]" />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] p-3.5 text-xs cursor-pointer">
            <span>Enable EPACK Learning Companion AI</span>
            <input type="checkbox" checked={ai.enabled} onChange={(e) => setAi({ ...ai, enabled: e.target.checked })} className="accent-[#41D9FF]" />
          </label>
          <label className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1220] p-3.5 text-xs cursor-pointer">
            <span>Enable Bilingual Hindi Support (हिन्दी)</span>
            <input type="checkbox" checked={ai.hindi_enabled} onChange={(e) => setAi({ ...ai, hindi_enabled: e.target.checked })} className="accent-[#41D9FF]" />
          </label>
          <button
            type="button"
            onClick={saveToggles}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white"
          >
            <Save className="h-3.5 w-3.5" /> Save Settings
          </button>
        </div>

        {/* Notification Broadcast */}
        <form onSubmit={sendBroadcast} className="panel-surface rounded-2xl p-6 space-y-3.5">
          <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
            <Bell className="h-4 w-4 text-[#41D9FF]" /> Send Training Reminder / Broadcast
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={bType} onChange={(e) => setBType(e.target.value as "deadline" | "assignment" | "system")} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              <option value="deadline">Deadline Reminder</option>
              <option value="assignment">New Module Assigned</option>
              <option value="system">Academy Announcement</option>
            </select>
            <select value={bDept} onChange={(e) => setBDept(e.target.value)} className="rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-xs text-[#F5F7FA]">
              <option value="">All Departments</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <input required placeholder="Notification title" value={bTitle} onChange={(e) => setBTitle(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3.5 py-2 text-xs text-[#F5F7FA]" />
          <textarea required rows={3} placeholder="Reminder message..." value={bMessage} onChange={(e) => setBMessage(e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#070B12] p-3 text-xs text-[#F5F7FA]" />
          <button type="submit" className="rounded-xl bg-[#25C481] px-5 py-2.5 text-xs font-bold text-[#070B12]">
            Broadcast Notification
          </button>
        </form>
      </div>

      {/* RBAC Matrix */}
      <div className="panel-surface rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-base font-bold text-[#F5F7FA] flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#41D9FF]" /> Role-Based Access Control (RBAC) Matrix
        </h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {roles.map((r) => (
            <div key={r.code} className="rounded-xl border border-white/10 bg-[#0B1220] p-4 text-xs">
              <p className="font-mono text-[10px] text-[#41D9FF] uppercase">{r.code}</p>
              <p className="font-semibold text-[#F5F7FA] mt-0.5">{r.name}</p>
              <p className="text-[11px] text-[#AAB6C6] mt-1">{r.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Full Audit Log */}
      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="border-b border-white/10 bg-[#101827] px-5 py-3.5 text-sm font-semibold text-[#F5F7FA]">
          Security & Administrative Audit Log (Latest 40 Events)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[10px] uppercase text-[#AAB6C6]">
              <tr>
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Action</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Entity</th>
                <th className="px-4 py-2.5">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] font-mono text-[11px]">
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-2.5 text-[#AAB6C6] whitespace-nowrap">{formatDisplayDateTime(a.created_at)}</td>
                  <td className="px-4 py-2.5 text-[#41D9FF]">{a.action}</td>
                  <td className="px-4 py-2.5 text-[#F5F7FA]">{a.actor_email || "System"}</td>
                  <td className="px-4 py-2.5 text-[#AAB6C6]">{a.entity_type}</td>
                  <td className="px-4 py-2.5 text-[#AAB6C6]">{a.ip_address || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
