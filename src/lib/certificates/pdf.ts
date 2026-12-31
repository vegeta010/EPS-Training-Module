import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import QRCode from "qrcode";
import { formatDisplayDate } from "@/lib/format-date";

export interface CertificatePdfData {
  certificateCode: string;
  employeeName: string;
  employeeCode: string;
  courseTitle: string;
  completionDate: string;
  assessmentScore: number;
  validUntil: string | null;
  signatoryPlaceholder: string;
  isDemo: boolean;
  verificationFullUrl: string;
  disclaimerText?: string;
}

/**
 * pdf-lib StandardFonts use WinAnsi encoding. Sanitize text to clean ASCII
 * so no em-dash, arrow, or Unicode glyph can ever fail PDF rendering.
 */
function toWinAnsi(input: string): string {
  return input
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function generateCertificatePdf(
  data: CertificatePdfData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([842, 595]); // Landscape A4
  const { width, height } = page.getSize();

  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontMono = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Dark obsidian navy background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: rgb(0.027, 0.043, 0.071), // #070B12
  });

  // Secondary panel frame
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    color: rgb(0.063, 0.094, 0.153), // #101827
    borderColor: rgb(0.141, 0.42, 0.992), // #246BFD
    borderWidth: 2,
  });

  // Inner cyan hairline accent border
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: rgb(0.255, 0.851, 1.0), // #41D9FF
    borderWidth: 0.75,
  });

  // Top accent bar
  page.drawRectangle({
    x: 34,
    y: height - 42,
    width: width - 68,
    height: 8,
    color: rgb(0.141, 0.42, 0.992),
  });

  // Approved EPACK Logo Placeholder Slot
  page.drawRectangle({
    x: 60,
    y: height - 114,
    width: 190,
    height: 46,
    color: rgb(0.078, 0.122, 0.188),
    borderColor: rgb(0.255, 0.851, 1.0),
    borderWidth: 1,
  });
  page.drawText("APPROVED EPACK LOGO SLOT", {
    x: 74,
    y: height - 88,
    size: 9,
    font: fontMono,
    color: rgb(0.255, 0.851, 1.0),
  });
  page.drawText("EPACK EPS ACADEMY", {
    x: 74,
    y: height - 104,
    size: 11,
    font: fontBold,
    color: rgb(0.96, 0.97, 0.98),
  });

  // Demo or Official status pill top-right
  const statusLabel = data.isDemo
    ? "SAMPLE / DEMO CERTIFICATE (PENDING EPACK APPROVAL)"
    : "VERIFIED TRAINING COMPLETION";
  const statusColor = data.isDemo
    ? rgb(1.0, 0.71, 0.278) // #FFB547
    : rgb(0.145, 0.769, 0.506); // #25C481

  page.drawRectangle({
    x: width - 380,
    y: height - 102,
    width: 320,
    height: 26,
    color: rgb(0.078, 0.122, 0.188),
    borderColor: statusColor,
    borderWidth: 1,
  });
  page.drawText(toWinAnsi(statusLabel), {
    x: width - 368,
    y: height - 93,
    size: 8.5,
    font: fontBold,
    color: statusColor,
  });

  // Main Certificate Heading
  page.drawText("CERTIFICATE OF TRAINING COMPLETION", {
    x: 60,
    y: height - 165,
    size: 13,
    font: fontBold,
    color: rgb(0.255, 0.851, 1.0),
  });

  page.drawText("Learn the Material. Master the Process. Shape the Future.", {
    x: 60,
    y: height - 184,
    size: 10,
    font: fontRegular,
    color: rgb(0.667, 0.714, 0.776),
  });

  page.drawText("THIS CERTIFIES THAT", {
    x: 60,
    y: height - 230,
    size: 10,
    font: fontRegular,
    color: rgb(0.667, 0.714, 0.776),
  });

  page.drawText(toWinAnsi(data.employeeName), {
    x: 60,
    y: height - 268,
    size: 30,
    font: fontBold,
    color: rgb(0.961, 0.969, 0.98),
  });

  page.drawText(`Employee ID: ${toWinAnsi(data.employeeCode)}`, {
    x: 60,
    y: height - 292,
    size: 11,
    font: fontMono,
    color: rgb(0.255, 0.851, 1.0),
  });

  page.drawText("has successfully completed the assigned EPACK EPS Academy programme:", {
    x: 60,
    y: height - 330,
    size: 11,
    font: fontRegular,
    color: rgb(0.667, 0.714, 0.776),
  });

  page.drawText(toWinAnsi(data.courseTitle), {
    x: 60,
    y: height - 360,
    size: 20,
    font: fontBold,
    color: rgb(0.961, 0.969, 0.98),
  });

  // Metrics boxes
  const metrics = [
    { label: "ASSESSMENT SCORE", value: `${data.assessmentScore}%` },
    { label: "COMPLETION DATE", value: toWinAnsi(formatDisplayDate(data.completionDate)) },
    { label: "VALID UNTIL", value: data.validUntil ? toWinAnsi(formatDisplayDate(data.validUntil)) : "No Expiry" },
    { label: "CERTIFICATE ID", value: toWinAnsi(data.certificateCode) },
  ];

  metrics.forEach((m, idx) => {
    const bx = 60 + idx * 145;
    const by = 148;
    page.drawRectangle({
      x: bx,
      y: by,
      width: 136,
      height: 52,
      color: rgb(0.078, 0.122, 0.188),
      borderColor: rgb(0.18, 0.27, 0.42),
      borderWidth: 1,
    });
    page.drawText(m.label, {
      x: bx + 10,
      y: by + 34,
      size: 7.5,
      font: fontBold,
      color: rgb(0.667, 0.714, 0.776),
    });
    page.drawText(m.value, {
      x: bx + 10,
      y: by + 15,
      size: idx === 3 ? 8 : 11,
      font: fontMono,
      color: rgb(0.961, 0.969, 0.98),
    });
  });

  // Signatory line
  page.drawLine({
    start: { x: 60, y: 102 },
    end: { x: 320, y: 102 },
    thickness: 1,
    color: rgb(0.4, 0.5, 0.65),
  });
  page.drawText(toWinAnsi(data.signatoryPlaceholder), {
    x: 60,
    y: 86,
    size: 9.5,
    font: fontBold,
    color: rgb(0.961, 0.969, 0.98),
  });
  page.drawText("Authorised Signatory Placeholder - EPACK EPS Academy", {
    x: 60,
    y: 72,
    size: 8,
    font: fontRegular,
    color: rgb(0.667, 0.714, 0.776),
  });

  // Verification QR Code
  const qrBuffer = await QRCode.toBuffer(data.verificationFullUrl, {
    type: "png",
    width: 180,
    margin: 1,
    color: { dark: "#070B12", light: "#F5F7FA" },
  });
  const qrImage = await pdfDoc.embedPng(qrBuffer);
  page.drawRectangle({
    x: width - 178,
    y: 78,
    width: 118,
    height: 136,
    color: rgb(0.078, 0.122, 0.188),
    borderColor: rgb(0.255, 0.851, 1.0),
    borderWidth: 1,
  });
  page.drawImage(qrImage, {
    x: width - 167,
    y: 104,
    width: 96,
    height: 96,
  });
  page.drawText("SCAN TO VERIFY", {
    x: width - 157,
    y: 87,
    size: 8,
    font: fontMono,
    color: rgb(0.255, 0.851, 1.0),
  });

  // Footer disclaimer
  const disclaimer =
    data.disclaimerText ||
    (data.isDemo
      ? "NOTICE: This is a sample demo completion certificate. It is not an official EPACK Petrochem qualification until formal certification approval."
      : "Verify authenticity online via the Certificate ID or QR code above.");

  page.drawText(toWinAnsi(disclaimer), {
    x: 60,
    y: 48,
    size: 7.5,
    font: fontRegular,
    color: rgb(1.0, 0.71, 0.278),
  });

  return pdfDoc.save();
}
