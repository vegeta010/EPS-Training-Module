import React from "react";
import { dbAll, dbGet, safeJsonParse } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { SettingsAdminClient } from "@/components/admin/SettingsAdminClient";

export default async function AdminSettingsPage() {
  const lbRow = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'leaderboard_enabled'`
  );
  const aiRow = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'ai_companion_config'`
  );

  const leaderboardEnabled =
    safeJsonParse<{ enabled?: boolean }>(lbRow?.value_json, { enabled: true }).enabled !== false;
  const aiConfig = safeJsonParse(aiRow?.value_json, {
    enabled: true,
    hindi_enabled: true,
    strict_approved_only: true,
  });

  const roles = dbAll<{
    code: string;
    name: string;
    description: string;
    permissions_json: string;
  }>(`SELECT code, name, description, permissions_json FROM roles ORDER BY id ASC`);

  const departments = dbAll<{ id: string; name: string }>(
    `SELECT id, name FROM departments ORDER BY name ASC`
  );

  const auditLogs = dbAll<{
    id: string;
    action: string;
    entity_type: string;
    actor_email: string | null;
    ip_address: string | null;
    created_at: string;
  }>(
    `SELECT a.id, a.action, a.entity_type, u.email as actor_email, a.ip_address, a.created_at
     FROM audit_logs a
     LEFT JOIN users u ON u.id = a.actor_user_id
     ORDER BY a.created_at DESC
     LIMIT 40`
  );

  return (
    <AuthenticatedShell requireAdminRoles={["super_admin"]}>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            SECURITY, PERMISSIONS & GOVERNANCE
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Settings, RBAC & Audit Logs
          </h1>
        </div>
        <SettingsAdminClient
          leaderboardEnabled={leaderboardEnabled}
          aiConfig={aiConfig}
          roles={roles}
          departments={departments}
          auditLogs={auditLogs}
        />
      </div>
    </AuthenticatedShell>
  );
}
