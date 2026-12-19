import React from "react";
import { dbAll, dbGet, safeJsonParse } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { CertificateAdminClient } from "@/components/admin/CertificateAdminClient";

export default async function AdminCertificatesPage() {
  const row = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'certificate_config'`
  );
  const cfg = safeJsonParse(row?.value_json, {
    min_passing_score: 70,
    max_retakes: 3,
    validity_days: 365,
    renewal_window_days: 30,
    signatory_placeholder: "Head of Training & Development (Pending EPACK Approval)",
    official_epack_approved: false,
    disclaimer_text:
      "SAMPLE TRAINING CERTIFICATE - Pending formal EPACK Petrochem certification wording approval.",
  });

  const certificates = dbAll<{
    id: string;
    certificate_code: string;
    employee_name: string;
    employee_code: string;
    course_title: string;
    assessment_score: number;
    issued_at: string;
    status: string;
  }>(`SELECT * FROM certificates ORDER BY issued_at DESC LIMIT 50`);

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin", "hr_admin", "training_admin"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            CREDENTIAL GOVERNANCE
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Certificate Management
          </h1>
        </div>
        <CertificateAdminClient config={cfg} certificates={certificates} />
      </div>
    </AuthenticatedShell>
  );
}
