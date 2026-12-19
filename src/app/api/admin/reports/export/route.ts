import { NextRequest, NextResponse } from "next/server";
import "@/lib/db/seed";
import { dbAll } from "@/lib/db";
import { getClientIp, requireApiRole } from "@/lib/auth/session";
import { logAudit } from "@/lib/audit";

export const runtime = "nodejs";

function escapeCsv(v: unknown): string {
  const str = String(v ?? "");
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  const auth = await requireApiRole([
    "super_admin",
    "hr_admin",
    "training_admin",
    "department_manager",
  ]);
  if (auth.error) return auth.error;

  const format = request.nextUrl.searchParams.get("format") || "csv";
  const isDeptMgr = auth.user.roleCode === "department_manager";

  const rows = dbAll<{
    employee_code: string;
    full_name: string;
    department_name: string;
    designation: string;
    current_level_number: number;
    total_xp: number;
    completed_courses: number;
    avg_quiz_score: number | null;
    certificates_earned: number;
    training_deadline: string | null;
  }>(
    `SELECT e.employee_id as employee_code, e.full_name, d.name as department_name,
            e.designation, e.current_level_number, e.total_xp, e.training_deadline,
            (SELECT COUNT(*) FROM employee_enrolments ee WHERE ee.user_id = e.user_id AND ee.status = 'completed') as completed_courses,
            (SELECT ROUND(AVG(score_percent), 1) FROM quiz_attempts qa WHERE qa.user_id = e.user_id) as avg_quiz_score,
            (SELECT COUNT(*) FROM certificates c WHERE c.user_id = e.user_id AND c.status = 'active') as certificates_earned
     FROM employees e
     JOIN departments d ON d.id = e.department_id
     ${isDeptMgr ? "WHERE e.department_id = ?" : ""}
     ORDER BY d.name ASC, e.full_name ASC`,
    isDeptMgr ? [auth.user.departmentId] : []
  );

  logAudit({
    actorUserId: auth.user.userId,
    action: "REPORT_EXPORTED",
    entityType: "report",
    metadata: { format, rowCount: rows.length, scopedDepartment: isDeptMgr ? auth.user.departmentName : "ALL" },
    ipAddress: getClientIp(request),
  });

  const headers = [
    "Employee ID",
    "Employee Name",
    "Department",
    "Designation",
    "Current Level",
    "Total XP",
    "Completed Levels",
    "Avg Assessment Score (%)",
    "Active Certificates",
    "Training Deadline",
  ];

  if (format === "xls") {
    // Excel-compatible SpreadsheetML XML
    const xmlRows = [
      headers,
      ...rows.map((r) => [
        r.employee_code,
        r.full_name,
        r.department_name,
        r.designation,
        r.current_level_number,
        r.total_xp,
        r.completed_courses,
        r.avg_quiz_score ?? 0,
        r.certificates_earned,
        r.training_deadline || "",
      ]),
    ]
      .map(
        (cols) =>
          `<Row>${cols
            .map(
              (c) =>
                `<Cell><Data ss:Type="${typeof c === "number" ? "Number" : "String"}">${String(c)
                  .replace(/&/g, "&amp;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;")}</Data></Cell>`
            )
            .join("")}</Row>`
      )
      .join("");

    const xml = `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="EPACK_Training_Report">
    <Table>${xmlRows}</Table>
  </Worksheet>
</Workbook>`;

    return new NextResponse(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.ms-excel; charset=utf-8",
        "Content-Disposition": `attachment; filename="epack-eps-academy-report.xls"`,
      },
    });
  }

  // UTF-8 BOM + CSV for seamless Excel opening
  const csvLines = [
    headers.map(escapeCsv).join(","),
    ...rows.map((r) =>
      [
        r.employee_code,
        r.full_name,
        r.department_name,
        r.designation,
        r.current_level_number,
        r.total_xp,
        r.completed_courses,
        r.avg_quiz_score ?? 0,
        r.certificates_earned,
        r.training_deadline || "",
      ]
        .map(escapeCsv)
        .join(",")
    ),
  ];

  return new NextResponse("\uFEFF" + csvLines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="epack-eps-academy-report.csv"`,
    },
  });
}
