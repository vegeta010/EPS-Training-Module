import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbGet, safeJsonParse } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth/session";
import { generateCertificatePdf } from "@/lib/certificates/pdf";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const cert = dbGet<{
    id: string;
    certificate_code: string;
    user_id: string;
    course_title: string;
    employee_name: string;
    employee_code: string;
    assessment_score: number;
    issued_at: string;
    valid_until: string | null;
    status: string;
    signatory_placeholder: string;
    is_demo: number;
    verification_url: string;
  }>(`SELECT * FROM certificates WHERE id = ? OR certificate_code = ?`, [id, id]);

  if (!cert) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  const isPrivileged = ["super_admin", "hr_admin", "training_admin"].includes(
    auth.user.roleCode
  );
  if (cert.user_id !== auth.user.userId && !isPrivileged) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const settingRow = dbGet<{ value_json: string }>(
    `SELECT value_json FROM system_settings WHERE key = 'certificate_config'`
  );
  const certCfg = safeJsonParse<{ disclaimer_text?: string }>(settingRow?.value_json, {});

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ||
    request.nextUrl.origin ||
    "http://localhost:3000";

  const pdfBytes = await generateCertificatePdf({
    certificateCode: cert.certificate_code,
    employeeName: cert.employee_name,
    employeeCode: cert.employee_code,
    courseTitle: cert.course_title,
    completionDate: cert.issued_at,
    assessmentScore: cert.assessment_score,
    validUntil: cert.valid_until,
    signatoryPlaceholder: cert.signatory_placeholder,
    isDemo: Boolean(cert.is_demo),
    verificationFullUrl: `${origin}${cert.verification_url}`,
    disclaimerText: certCfg.disclaimer_text,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cert.certificate_code}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
