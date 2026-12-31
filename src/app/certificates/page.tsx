import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, Download, QrCode, ArrowRight, ShieldAlert } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { dbAll } from "@/lib/db";
import { isCertificationDemo } from "@/lib/governance";
import { formatDisplayDate } from "@/lib/format-date";
import { AuthenticatedShell } from "@/components/layout/AuthenticatedShell";
import { DemoBanner, StatusPill } from "@/components/ui/Primitives";

export default async function CertificatesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const certificates = dbAll<{
    id: string;
    certificate_code: string;
    course_title: string;
    course_version: number;
    employee_name: string;
    employee_code: string;
    assessment_score: number;
    issued_at: string;
    valid_until: string | null;
    status: string;
    signatory_placeholder: string;
    is_demo: number;
    verification_url: string;
  }>(
    `SELECT * FROM certificates WHERE user_id = ? ORDER BY issued_at DESC`,
    [user.userId]
  );

  const showCertBanner = isCertificationDemo() || certificates.some((c) => c.is_demo);

  return (
    <AuthenticatedShell>
      <div className="space-y-6">
        <DemoBanner
          show={showCertBanner}
          title="CERTIFICATION GOVERNANCE"
          message="Generated demo certificates clearly display a sample notice until EPACK Petrochem formally approves official certification wording and authorised signatories."
        />

        <div>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#41D9FF]">
            VERIFIABLE EMPLOYEE CREDENTIALS
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F5F7FA] mt-1">
            My Certificates
          </h1>
        </div>

        {certificates.length === 0 ? (
          <div className="panel-surface rounded-2xl p-10 text-center space-y-4">
            <BadgeCheck className="h-12 w-12 text-[#41D9FF] mx-auto" />
            <h2 className="font-display text-xl font-bold text-[#F5F7FA]">
              Earn Your First EPACK EPS Academy Certificate
            </h2>
            <p className="text-xs text-[#AAB6C6] max-w-md mx-auto">
              Pass the Level 01 Final Assessment ("Introduction to EPS") to unlock an instant
              downloadable PDF certificate complete with a unique verification QR code.
            </p>
            <Link
              href="/quizzes/level-01-assessment"
              className="inline-flex items-center gap-2 rounded-xl bg-[#246BFD] px-5 py-3 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
            >
              Take Level 01 Final Assessment <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="grid lg:grid-cols-2 gap-6">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="panel-surface rounded-2xl overflow-hidden border border-[#246BFD]/40"
              >
                {/* Certificate Visual Preview Header */}
                <div className="bg-gradient-to-br from-[#0B1220] via-[#101A2D] to-[#14233B] p-6 border-b border-white/10 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded border border-[#41D9FF]/35 bg-[#070B12] px-2.5 py-1 font-mono text-[10px] text-[#41D9FF]">
                      APPROVED EPACK LOGO SLOT
                    </span>
                    <StatusPill variant={cert.is_demo ? "warning" : "success"}>
                      {cert.is_demo ? "SAMPLE / DEMO" : "ACTIVE"}
                    </StatusPill>
                  </div>

                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-widest text-[#41D9FF]">
                      CERTIFICATE OF COMPLETION
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#F5F7FA] mt-1">
                      {cert.course_title}
                    </h2>
                    <p className="text-xs text-[#AAB6C6] mt-1">
                      Awarded to <strong className="text-[#F5F7FA]">{cert.employee_name}</strong> (
                      <span className="font-mono">{cert.employee_code}</span>)
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 text-[11px] font-mono">
                    <div className="rounded-lg bg-[#070B12]/70 p-2.5 border border-white/[0.06]">
                      <p className="text-[9px] text-[#AAB6C6]">SCORE</p>
                      <p className="text-sm font-bold text-[#25C481]">{cert.assessment_score}%</p>
                    </div>
                    <div className="rounded-lg bg-[#070B12]/70 p-2.5 border border-white/[0.06]">
                      <p className="text-[9px] text-[#AAB6C6]">ISSUED</p>
                      <p className="text-xs font-bold text-[#F5F7FA]">
                        {formatDisplayDate(cert.issued_at)}
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#070B12]/70 p-2.5 border border-white/[0.06]">
                      <p className="text-[9px] text-[#AAB6C6]">VALID UNTIL</p>
                      <p className="text-xs font-bold text-[#F5F7FA]">
                        {cert.valid_until ? formatDisplayDate(cert.valid_until) : "No Expiry"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#AAB6C6]">Certificate ID</span>
                    <span className="text-[#41D9FF]">{cert.certificate_code}</span>
                  </div>
                  <div className="text-[11px] text-[#AAB6C6] flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-[#FFB547] shrink-0" />
                    Signatory: {cert.signatory_placeholder}
                  </div>
                  <div className="flex flex-wrap gap-2.5 pt-2">
                    <a
                      href={`/api/certificates/${cert.id}/pdf`}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#246BFD] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1C5CE5]"
                    >
                      <Download className="h-4 w-4" /> Download PDF Certificate
                    </a>
                    <Link
                      href={cert.verification_url}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-[#101827] px-4 py-2.5 text-xs font-medium text-[#F5F7FA] hover:border-[#41D9FF]/50"
                    >
                      <QrCode className="h-4 w-4 text-[#41D9FF]" /> Verify QR Page
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AuthenticatedShell>
  );
}
