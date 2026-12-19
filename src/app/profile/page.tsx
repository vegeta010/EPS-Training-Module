import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { ProfileClient } from "@/components/profile/ProfileClient";

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            EMPLOYEE ACCOUNT & PRIVACY
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            My Profile & Security
          </h1>
        </div>
        <ProfileClient user={user} />
      </div>
    </AuthenticatedShell>
  );
}
