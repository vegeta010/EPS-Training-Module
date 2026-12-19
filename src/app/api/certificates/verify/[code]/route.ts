import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet } from "@/lib/db";

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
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
    [code]
  );

  if (!cert) {
    return NextResponse.json(
      { valid: false, error: "Certificate ID not found in EPACK EPS Academy registry." },
      { status: 404 }
    );
  }

  return NextResponse.json({
    valid: cert.status === "active",
    certificate: {
      ...cert,
      isDemo: Boolean(cert.is_demo),
    },
  });
}
