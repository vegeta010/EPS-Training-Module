import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { dbGet } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";

export async function AuthenticatedShell({
  children,
  currentLessonId,
  requireAdminRoles,
}: {
  children: React.ReactNode;
  currentLessonId?: string;
  requireAdminRoles?: string[];
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  if (
    requireAdminRoles &&
    user.roleCode !== "super_admin" &&
    !requireAdminRoles.includes(user.roleCode)
  ) {
    redirect("/dashboard");
  }

  const unread =
    dbGet<{ cnt: number }>(
      `SELECT COUNT(*) as cnt FROM notifications WHERE user_id = ? AND is_read = 0`,
      [user.userId]
    )?.cnt ?? 0;

  return (
    <AppShell
      user={{ ...user, unreadNotifications: unread }}
      currentLessonId={currentLessonId}
    >
      {children}
    </AppShell>
  );
}
