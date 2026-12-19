import React from "react";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { SupportTicketForm } from "@/components/help/SupportTicketForm";

export const dynamic = "force-dynamic";

export default async function HelpPage() {
  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            LEARNER ASSISTANCE & TRAINER ESCALATION
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            Help & Support Center
          </h1>
          <p className="text-xs text-[#AAB6C6] mt-1">
            Use the Learning Companion in the top bar for instant course explanations, or escalate
            technical and SOP questions directly to EPACK trainers below.
          </p>
        </div>
        <SupportTicketForm />
      </div>
    </AuthenticatedShell>
  );
}
