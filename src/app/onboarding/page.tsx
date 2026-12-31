import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { getCurriculumBannerState } from "@/lib/governance";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { OnboardingClient } from "@/components/onboarding/OnboardingClient";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const banner = getCurriculumBannerState();

  return (
    <AuthenticatedShell>
      <OnboardingClient user={user} banner={banner} />
    </AuthenticatedShell>
  );
}
