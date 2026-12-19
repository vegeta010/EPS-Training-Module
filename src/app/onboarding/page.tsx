import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { OnboardingClient } from "@/components/onboarding/OnboardingClient";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AuthenticatedShell>
      <OnboardingClient user={user} />
    </AuthenticatedShell>
  );
}
