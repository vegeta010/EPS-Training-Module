import React from "react";
import Link from "next/link";
import { CheckCircle2, XCircle, ShieldAlert } from "lucide-react";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";
import { formatDisplayDate } from "@/lib/format-date";
import { BrandLogo } from "@/components/brand/BrandLogo";

export default async function PublicCertificateVerifyPage({
  params,
}: {
  params: Promise<{ certificateCode: string }>;
}) {
  const { certificateCode } = await params;

  const cert = dbGet<{
    certificate_code: string;
    course_title: string;
    course_version: number;
    employee_name: string;
    employee_code: string;
    assessment_score: number;
    issued_at: string;
    valid_until: string | null;
    status: string;
    is_demo: number;
    signatory_placeholder: string;
  }>(
    `SELECT certificate_code, course_title, course_version, employee_name, employee_code,
            assessment_score, issued_at, valid_until, status, is_demo, signatory_placeholder
     FROM certificates WHERE certificate_code = ?`,
    [certificateCode]
  );

  const valid = Boolean(cert && cert.status === "active");

  return (
    <div className="min-h-screen bg-[#070B12] industrial-grid flex items-center justify-center p-6">
      <div className="w-full max-w-xl space-y-6">
        <BrandLogo showSlotTag />
        <div className="panel-surface rounded-2xl p-8 space-y-6">
          <div className="flex items-center gap-3">
            {valid ? (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#25C481]/20 text-[#25C481]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF5D68]/20 text-[#FF5D68]">
                <XCircle className="h-7 w-7" />
              </div>
            )}
            <div>
              <p className="font-mono text-xs text-[#41D9FF]">CERTIFICATE REGISTRY VERIFICATION</p>
              <h1 className="font-display text-2xl font-bold text-[#F5F7FA]">
                {valid ? "Certificate Verified" : "Certificate Not Valid"}
              </h1>
            </div>
          </div>

          {cert ? (
            <>
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                {[
                  ["Certificate ID", cert.certificate_code],
                  ["Status", cert.status.toUpperCase()],
                  ["Recipient", cert.employee_name],
                  ["Employee ID", cert.employee_code],
                  ["Programme", `${cert.course_title} (v${cert.course_version}.0)`],
                  ["Assessment Score", `${cert.assessment_score}%`],
                  ["Issued Date", formatDisplayDate(cert.issued_at)],
                  ["Valid Until", cert.valid_until ? formatDisplayDate(cert.valid_until) : "No Expiry"],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-xl border border-white/10 bg-[#0B1220] p-3.5">
                    <p className="text-[10px] font-mono text-[#AAB6C6]">{label}</p>
                    <p className="mt-1 font-semibold text-[#F5F7FA]">{val}</p>
                  </div>
                ))}
              </div>
              {cert.is_demo ? (
                <div className="rounded-xl border border-[#FFB547]/35 bg-[#FFB547]/10 p-3.5 text-xs text-[#FFB547] flex items-start gap-2">
                  <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Sample / Demo Certificate — Pending official EPACK Petrochem certification
                    approval. Signatory: {cert.signatory_placeholder}
                  </span>
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-xs text-[#AAB6C6]">
              No certificate matching code <code className="text-[#41D9FF]">{certificateCode}</code>{" "}
              exists in the EPACK EPS Academy registry.
            </p>
          )}

          <Link
            href="/login"
            className="inline-block rounded-xl bg-[#246BFD] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Return to EPACK EPS Academy
          </Link>
        </div>
      </div>
    </div>
  );
}
