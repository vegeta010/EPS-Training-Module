import "@/lib/db/seed";
import { dbRun, newId, nowIso } from "@/lib/db";

export function logAudit(params: {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    dbRun(
      `INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, metadata_json, ip_address, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("aud"),
        params.actorUserId,
        params.action,
        params.entityType,
        params.entityId ?? null,
        JSON.stringify(params.metadata ?? {}),
        params.ipAddress ?? null,
        nowIso(),
      ]
    );
  } catch (err) {
    console.error("[audit] Failed to record audit log:", err);
  }
}
