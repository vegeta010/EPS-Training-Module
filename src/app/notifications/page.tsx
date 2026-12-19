import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { NotificationsClient, type NotificationItem } from "@/components/notifications/NotificationsClient";

export default async function NotificationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const rows = dbAll<NotificationItem>(
    `SELECT id, type, title, message, action_url, is_read, created_at
     FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`,
    [user.userId]
  );

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            ACADEMY ALERTS & REMINDERS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Notifications
          </h1>
        </div>
        <NotificationsClient initial={rows} />
      </div>
    </AuthenticatedShell>
  );
}
