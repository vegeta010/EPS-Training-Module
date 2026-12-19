"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Download, Ban, CheckCircle2 } from "lucide-react";

export function CertificateAdminClient({
  config,
  certificates,
}: {
  config: {
    min_passing_score: number;
    max_retakes: number;
    validity_days: number;
    renewal_window_days: number;
    signatory_placeholder: string;
    official_epack_approved: boolean;
    disclaimer_text: string;
  };
  certificates: Array<{
    id: string;
    certificate_code: string;
    employee_name: string;
    employee_code: string;
    course_title: string;
    assessment_score: number;
    issued_at: string;
    status: string;
  }>;
}) {
  const router = useRouter();
  const [cfg, setCfg] = useState(config);
  const [msg, setMsg] = useState<string | null>(null);

  async function saveConfig(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_setting",
        key: "certificate_config",
        value: cfg,
      }),
    });
    if (res.ok) {
      setMsg("Certificate governance configuration updated.");
      router.refresh();
    }
  }

  async function revoke(id: string) {
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "revoke_certificate", certificateId: id }),
    });
    if (res.ok) {
      setMsg("Certificate revoked.");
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

      <form onSubmit={saveConfig} className="panel-surface rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-base font-bold text-[#F5F7FA]">
          Certification Rules & Official Approval Controls
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[#AAB6C6] mb-1">Minimum Passing Score (%)</label>
            <input type="number" min={50} max={100} value={cfg.min_passing_score} onChange={(e) => setCfg({ ...cfg, min_passing_score: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-[#F5F7FA]" />
          </div>
          <div>
            <label className="block text-[#AAB6C6] mb-1">Max Retake Attempts</label>
            <input type="number" min={1} max={10} value={cfg.max_retakes} onChange={(e) => setCfg({ ...cfg, max_retakes: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-[#F5F7FA]" />
          </div>
          <div>
            <label className="block text-[#AAB6C6] mb-1">Validity Period (Days)</label>
            <input type="number" min={30} max={3650} value={cfg.validity_days} onChange={(e) => setCfg({ ...cfg, validity_days: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-[#F5F7FA]" />
          </div>
          <div>
            <label className="block text-[#AAB6C6] mb-1">Renewal Reminder Window (Days)</label>
            <input type="number" min={7} max={180} value={cfg.renewal_window_days} onChange={(e) => setCfg({ ...cfg, renewal_window_days: Number(e.target.value) })} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-[#F5F7FA]" />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-[#AAB6C6] mb-1">Authorised Signatory Placeholder</label>
            <input value={cfg.signatory_placeholder} onChange={(e) => setCfg({ ...cfg, signatory_placeholder: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#070B12] px-3 py-2 text-[#F5F7FA]" />
          </div>
          <label className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#0B1220] px-4 py-2.5 text-xs text-[#F5F7FA] cursor-pointer mt-5">
            <input type="checkbox" checked={cfg.official_epack_approved} onChange={(e) => setCfg({ ...cfg, official_epack_approved: e.target.checked })} className="accent-[#25C481]" />
            EPACK Petrochem Officially Approved Certificate Wording
          </label>
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white">
          <Save className="h-3.5 w-3.5" /> Save Certification Rules
        </button>
      </form>

      <div className="panel-surface rounded-2xl overflow-hidden">
        <div className="border-b border-white/10 bg-[#101827] px-5 py-3.5 text-sm font-semibold text-[#F5F7FA]">
          Issued Certificates Registry ({certificates.length})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/10 bg-[#0B1220] font-mono text-[10px] uppercase text-[#AAB6C6]">
              <tr>
                <th className="px-4 py-3">Certificate ID</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {certificates.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-[#41D9FF]">{c.certificate_code}</td>
                  <td className="px-4 py-3">
                    {c.employee_name} <span className="font-mono text-[#AAB6C6]">({c.employee_code})</span>
                  </td>
                  <td className="px-4 py-3 text-[#AAB6C6]">{c.course_title}</td>
                  <td className="px-4 py-3 font-mono text-[#25C481]">{c.assessment_score}%</td>
                  <td className="px-4 py-3 font-mono uppercase">{c.status}</td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <a
                      href={`/api/certificates/${c.id}/pdf`}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#101827] px-2.5 py-1 text-[11px] text-[#41D9FF]"
                    >
                      <Download className="h-3 w-3" /> PDF
                    </a>
                    {c.status === "active" && (
                      <button
                        type="button"
                        onClick={() => revoke(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#FF5D68]/30 bg-[#FF5D68]/10 px-2.5 py-1 text-[11px] text-[#FF5D68]"
                      >
                        <Ban className="h-3 w-3" /> Revoke
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
